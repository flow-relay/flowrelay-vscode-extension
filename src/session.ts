/**
 * @license
 * Flow Relay credential storage and token renewal
 * Copyright (c) 2026 Adriano Sorbello (atrisorb) <https://github.com/atrisorb>
 * Licensed under GNU Affero General Public License v3.0 or later (AGPL-3.0-or-later)
 */

import { randomUUID } from 'crypto';
import { apiKeySource, needsSignIn, sessionEnded, type CredentialSource } from './api';
import type { AuthMode } from './access';
import {
  OAUTH_SCOPES,
  SIGN_IN_TEXT,
  authorizationUrl,
  discover,
  exchangeCode,
  parseJson,
  randomToken,
  refreshTokens,
  revokeToken,
  sameSecret,
  type TokenSet,
} from './oauth';
import type { DisposableLike } from './vscode-compat';

export const API_KEY_SECRET = 'flowrelay.apiKey';
export const OAUTH_SECRET = 'flowrelay.oauth';
export const PENDING_SECRET = 'flowrelay.oauth.pending';
export const LEASE_SECRET = 'flowrelay.oauth.lease';

const PENDING_TTL_MS = 10 * 60_000;
const RENEW_EARLY_MS = 5 * 60_000;
// Longer than one renewal: discovery and two token requests at 8 seconds each.
const LEASE_TTL_MS = 30_000;
const LEASE_POLL_MS = 250;
const LEASE_SETTLE_MS = 50;
const SIGN_IN_POLL_MS = 1_000;

export interface SecretsLike {
  get(key: string): PromiseLike<string | undefined>;
  store(key: string, value: string): PromiseLike<void>;
  delete(key: string): PromiseLike<void>;
  onDidChange(listener: (event: { key: string }) => void): DisposableLike;
}

export interface StoredSession {
  id: string;
  origin: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  scopes: string[];
}

interface PendingSignIn {
  state: string;
  verifier: string;
  redirect: string;
  origin: string;
  issuerRequired: boolean;
  expiresAt: number;
}

type Credential = { kind: 'none' } | { kind: 'key'; key: string } | { kind: 'oauth'; session: StoredSession };

export interface SignInCalls {
  discover: typeof discover;
  exchangeCode: typeof exchangeCode;
  refreshTokens: typeof refreshTokens;
  revokeToken: typeof revokeToken;
}

export interface SessionDeps {
  secrets: SecretsLike;
  origin(): string;
  calls?: SignInCalls;
  now?(): number;
  wait?(ms: number): Promise<void>;
}

export class SignInError extends Error {}

function readSession(raw: string | undefined): StoredSession | null {
  const v = parseJson(raw);
  if (!v || !Array.isArray(v.scopes) || typeof v.expiresAt !== 'number') return null;
  const { id, origin, accessToken, refreshToken, expiresAt } = v;
  if (typeof id !== 'string' || typeof origin !== 'string' || typeof accessToken !== 'string' || typeof refreshToken !== 'string') return null;
  return { id, origin, accessToken, refreshToken, expiresAt, scopes: v.scopes.filter((s): s is string => typeof s === 'string') };
}

function readPending(raw: string | undefined): PendingSignIn | null {
  const v = parseJson(raw);
  if (!v || typeof v.expiresAt !== 'number') return null;
  const { state, verifier, redirect, origin, expiresAt } = v;
  if (typeof state !== 'string' || typeof verifier !== 'string' || typeof redirect !== 'string' || typeof origin !== 'string') return null;
  return { state, verifier, redirect, origin, issuerRequired: v.issuerRequired === true, expiresAt };
}

export class Session {
  private credential: Credential = { kind: 'none' };
  private renewing: Promise<StoredSession> | null = null;
  private completing: Promise<void> | null = null;
  private reads = 0;
  private readonly owner = randomUUID();
  private readonly listeners = new Set<() => void>();
  private readonly subscription: DisposableLike;
  private readonly calls: SignInCalls;
  private readonly now: () => number;
  private readonly wait: (ms: number) => Promise<void>;

  constructor(private readonly deps: SessionDeps) {
    this.calls = deps.calls ?? { discover, exchangeCode, refreshTokens, revokeToken };
    this.now = deps.now ?? Date.now;
    this.wait = deps.wait ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
    this.subscription = deps.secrets.onDidChange(({ key }) => {
      if (key === OAUTH_SECRET || key === API_KEY_SECRET) void this.load();
    });
  }

  dispose(): void {
    this.subscription.dispose();
    this.listeners.clear();
  }

  onChange(listener: () => void): void {
    this.listeners.add(listener);
  }

  get mode(): AuthMode {
    return this.credential.kind;
  }

  get scopes(): readonly string[] {
    return this.credential.kind === 'oauth' ? this.credential.session.scopes : OAUTH_SCOPES;
  }

  get apiKey(): string | undefined {
    return this.credential.kind === 'key' ? this.credential.key : undefined;
  }

  get source(): CredentialSource | null {
    if (this.credential.kind === 'none') return null;
    if (this.credential.kind === 'key') return apiKeySource(this.credential.key);
    return { kind: 'oauth', token: (origin, refused) => this.token(origin, refused) };
  }

  get identity(): string {
    if (this.credential.kind === 'key') return `key:${this.credential.key}`;
    if (this.credential.kind === 'oauth') return `oauth:${this.credential.session.id}`;
    return 'none';
  }

  async load(): Promise<void> {
    const read = ++this.reads;
    const [stored, key] = await Promise.all([this.readStored(), this.deps.secrets.get(API_KEY_SECRET)]);
    if (read !== this.reads) return;
    if (stored && stored.origin === this.deps.origin()) this.set({ kind: 'oauth', session: stored });
    else this.set(key ? { kind: 'key', key } : { kind: 'none' });
  }

  async useApiKey(key: string): Promise<boolean> {
    const confirmed = await this.signOut();
    await this.deps.secrets.store(API_KEY_SECRET, key);
    await this.load();
    return confirmed;
  }

  async signOut(): Promise<boolean> {
    await this.renewing?.catch(() => undefined);
    const stored = await this.readStored();
    try {
      return stored ? await this.calls.revokeToken(stored.origin, stored.refreshToken) : true;
    } finally {
      await this.clear();
    }
  }

  async beginSignIn(redirect: string): Promise<{ url: string; state: string }> {
    const origin = this.deps.origin();
    const endpoints = await this.calls.discover(origin);
    const pending: PendingSignIn = {
      state: randomToken(),
      verifier: randomToken(),
      redirect,
      origin,
      issuerRequired: endpoints.issuerRequired,
      expiresAt: this.now() + PENDING_TTL_MS,
    };
    await this.deps.secrets.store(PENDING_SECRET, JSON.stringify(pending));
    return { url: authorizationUrl(endpoints, pending), state: pending.state };
  }

  async waitForSignIn(state: string, signal: AbortSignal): Promise<'finished' | 'expired' | 'stopped'> {
    for (;;) {
      const pending = await this.readPending();
      if (pending?.state !== state) return 'finished';
      const expired = pending.expiresAt <= this.now();
      if (expired || signal.aborted) {
        await this.deps.secrets.delete(PENDING_SECRET);
        return expired ? 'expired' : 'stopped';
      }
      await this.wait(SIGN_IN_POLL_MS);
    }
  }

  completeSignIn(query: string): Promise<void> {
    this.completing ??= this.complete(new URLSearchParams(query)).finally(() => {
      this.completing = null;
    });
    return this.completing;
  }

  private async complete(answer: URLSearchParams): Promise<void> {
    const pending = await this.readPending();
    if (!pending && this.credential.kind === 'oauth') return;
    if (!pending || !sameSecret(pending.state, answer.get('state') ?? '') || pending.origin !== this.deps.origin()) {
      throw new SignInError(SIGN_IN_TEXT.mismatch);
    }
    const finish = () => this.deps.secrets.delete(PENDING_SECRET);
    if (pending.expiresAt <= this.now()) {
      await finish();
      throw new SignInError(SIGN_IN_TEXT.incomplete);
    }
    const endpoints = await this.calls.discover(pending.origin);
    const issuer = answer.get('iss');
    if (issuer === null ? pending.issuerRequired : issuer !== endpoints.issuer) throw new SignInError(SIGN_IN_TEXT.mismatch);
    const code = answer.get('code');
    if (answer.has('error') || !code) {
      await finish();
      throw new SignInError(answer.get('error') === 'access_denied' ? SIGN_IN_TEXT.denied : SIGN_IN_TEXT.incomplete);
    }
    const tokens = await this.calls.exchangeCode(endpoints, { code, redirect: pending.redirect, verifier: pending.verifier });
    if (!tokens) {
      await finish();
      throw new SignInError(SIGN_IN_TEXT.incomplete);
    }
    const previous = await this.readStored();
    await this.store(this.sessionFrom(tokens, { id: randomUUID(), origin: pending.origin, scopes: [...OAUTH_SCOPES] }));
    await this.deps.secrets.delete(API_KEY_SECRET);
    await finish();
    if (previous) void this.calls.revokeToken(previous.origin, previous.refreshToken);
  }

  private async token(origin: string, refused?: string): Promise<string> {
    const current = this.credential.kind === 'oauth' ? this.credential.session : null;
    if (current?.origin === origin && this.isUsable(current, refused)) return current.accessToken;
    this.renewing ??= this.renew(origin, refused).finally(() => {
      this.renewing = null;
    });
    const session = await this.renewing;
    if (session.origin !== origin) throw sessionEnded();
    return session.accessToken;
  }

  private isUsable(session: StoredSession, refused?: string): boolean {
    return session.accessToken !== refused && session.expiresAt - this.now() > RENEW_EARLY_MS;
  }

  private async renew(origin: string, refused?: string): Promise<StoredSession> {
    const giveUp = this.now() + LEASE_TTL_MS * 1.5;
    let stored = await this.current(origin);
    while (!this.isUsable(stored, refused) && !(await this.takeLease()) && this.now() < giveUp) {
      await this.wait(LEASE_POLL_MS);
      stored = await this.current(origin);
    }
    try {
      for (;;) {
        stored = await this.current(origin);
        if (this.isUsable(stored, refused)) return this.adopt(stored);
        const tokens = await this.calls.refreshTokens(stored.origin, stored.refreshToken);
        if (tokens) return await this.replace(stored, tokens);
        if ((await this.current(origin)).refreshToken !== stored.refreshToken) continue;
        await this.clear();
        throw sessionEnded();
      }
    } catch (err) {
      if (!needsSignIn(err) && refused === undefined && stored.expiresAt > this.now()) return stored;
      throw err;
    } finally {
      await this.releaseLease();
    }
  }

  private async replace(old: StoredSession, tokens: TokenSet): Promise<StoredSession> {
    const next = this.sessionFrom(tokens, old);
    const stored = await this.readStored();
    if (stored?.id !== old.id) {
      void this.calls.revokeToken(next.origin, next.refreshToken);
      await this.load();
      throw sessionEnded();
    }
    await this.store(next);
    return next;
  }

  private sessionFrom(tokens: TokenSet, base: Pick<StoredSession, 'id' | 'origin' | 'scopes'>): StoredSession {
    return {
      id: base.id,
      origin: base.origin,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresAt: this.now() + tokens.expiresInSeconds * 1000,
      scopes: tokens.scopes ?? base.scopes,
    };
  }

  private async current(origin: string): Promise<StoredSession> {
    const stored = await this.readStored();
    if (stored?.origin === origin) return stored;
    await this.load();
    throw sessionEnded();
  }

  private adopt(session: StoredSession): StoredSession {
    this.reads += 1;
    this.set({ kind: 'oauth', session });
    return session;
  }

  private async store(session: StoredSession): Promise<void> {
    this.adopt(session);
    await this.deps.secrets.store(OAUTH_SECRET, JSON.stringify(session));
  }

  private async clear(): Promise<void> {
    await Promise.all([OAUTH_SECRET, PENDING_SECRET, LEASE_SECRET].map((key) => this.deps.secrets.delete(key)));
    await this.load();
  }

  private set(next: Credential): void {
    const before = this.identity;
    this.credential = next;
    if (this.identity !== before) this.listeners.forEach((listener) => listener());
  }

  private async readStored(): Promise<StoredSession | null> {
    return readSession(await this.deps.secrets.get(OAUTH_SECRET));
  }

  private async readPending(): Promise<PendingSignIn | null> {
    return readPending(await this.deps.secrets.get(PENDING_SECRET));
  }

  private async leaseOwner(): Promise<string | null> {
    const lease = parseJson(await this.deps.secrets.get(LEASE_SECRET));
    if (typeof lease?.owner !== 'string' || typeof lease.expiresAt !== 'number') return null;
    const left = lease.expiresAt - this.now();
    return left > 0 && left <= LEASE_TTL_MS ? lease.owner : null;
  }

  private async takeLease(): Promise<boolean> {
    const owner = await this.leaseOwner();
    if (owner && owner !== this.owner) return false;
    await this.deps.secrets.store(LEASE_SECRET, JSON.stringify({ owner: this.owner, expiresAt: this.now() + LEASE_TTL_MS }));
    await this.wait(LEASE_SETTLE_MS);
    return (await this.leaseOwner()) === this.owner;
  }

  private async releaseLease(): Promise<void> {
    if ((await this.leaseOwner()) === this.owner) await this.deps.secrets.delete(LEASE_SECRET);
  }
}
