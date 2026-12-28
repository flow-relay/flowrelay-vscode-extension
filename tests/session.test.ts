import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FlowRelayApiError, needsSignIn } from '../src/api';
import { accessOf, refusal } from '../src/access';
import { OAUTH_REDIRECT_URIS, SIGN_IN_TEXT, type OAuthEndpoints, type TokenSet } from '../src/oauth';
import {
  API_KEY_SECRET,
  LEASE_SECRET,
  OAUTH_SECRET,
  PENDING_SECRET,
  Session,
  type SecretsLike,
  type SignInCalls,
  type StoredSession,
} from '../src/session';

const ORIGIN = 'https://www.flowrelay.it';
const HOUR = 3_600_000;
const REDIRECT = OAUTH_REDIRECT_URIS[0];

const endpoints = (origin: string): OAuthEndpoints => ({
  issuer: origin,
  authorization: `${origin}/oauth/authorize`,
  token: `${origin}/api/oauth/token`,
  revocation: `${origin}/api/oauth/revoke`,
  issuerRequired: true,
});
const tokenSet = (n: string, scopes: string[] | null = ['mcp:read']): TokenSet => ({ accessToken: `fr_${n}`, refreshToken: `frr_${n}`, expiresInSeconds: 86_400, scopes });

function world() {
  const data = new Map<string, string>();
  const listeners = new Set<(event: { key: string }) => void>();
  const emit = (key: string) => listeners.forEach((listener) => listener({ key }));
  const secrets: SecretsLike = {
    get: async (key) => data.get(key),
    store: async (key, value) => {
      data.set(key, value);
      emit(key);
    },
    delete: async (key) => {
      if (data.delete(key)) emit(key);
    },
    onDidChange: (listener) => {
      listeners.add(listener);
      return { dispose: () => listeners.delete(listener) };
    },
  };
  const clock = { now: 1_000_000_000 };
  const state = { origin: ORIGIN };
  const seen = { refreshed: [] as string[], revoked: [] as string[], exchanged: [] as string[] };
  const calls: SignInCalls = {
    discover: async (origin) => endpoints(origin),
    exchangeCode: async (_endpoints, { code }) => {
      seen.exchanged.push(code);
      return tokenSet('first');
    },
    refreshTokens: async (_origin, refreshToken) => {
      seen.refreshed.push(refreshToken);
      return tokenSet('next');
    },
    revokeToken: async (origin, refreshToken) => {
      seen.revoked.push(`${origin} ${refreshToken}`);
      return true;
    },
  };
  const open = async () => {
    const session = new Session({
      secrets,
      origin: () => state.origin,
      calls,
      now: () => clock.now,
      wait: (ms) =>
        new Promise((resolve) => {
          clock.now += ms;
          setImmediate(resolve);
        }),
    });
    await session.load();
    return session;
  };
  const seed = (over: Partial<StoredSession> = {}) =>
    data.set(
      OAUTH_SECRET,
      JSON.stringify({ id: 'g1', origin: ORIGIN, accessToken: 'fr_old', refreshToken: 'frr_old', expiresAt: clock.now + HOUR, scopes: ['mcp:read'], ...over }),
    );
  const stored = () => JSON.parse(data.get(OAUTH_SECRET) ?? 'null') as StoredSession | null;
  return { data, secrets, clock, state, seen, calls, open, seed, stored };
}

const callback = (state: string, over: Record<string, string> = {}) => new URLSearchParams({ state, iss: ORIGIN, code: 'c1', ...over }).toString();
const flush = () => new Promise((resolve) => setTimeout(resolve, 5));

test('a sign-in started in one window finishes in another and replaces the API key', async () => {
  const w = world();
  w.data.set(API_KEY_SECRET, 'fr_key');
  const [starter, receiver] = [await w.open(), await w.open()];
  assert.equal(starter.mode, 'key');
  const { state } = await starter.beginSignIn(REDIRECT);
  const waiting = starter.waitForSignIn(state, new AbortController().signal);
  await receiver.completeSignIn(callback(state));
  assert.equal(await waiting, 'finished');
  await flush();
  for (const session of [starter, receiver]) {
    assert.equal(session.mode, 'oauth');
    assert.deepEqual(session.scopes, ['mcp:read']);
    assert.equal(await session.source!.token(ORIGIN), 'fr_first');
  }
  assert.deepEqual([...w.data.keys()], [OAUTH_SECRET]);
});

test('a wrong state is refused and leaves the pending sign-in usable', async () => {
  const w = world();
  const session = await w.open();
  const { state } = await session.beginSignIn(REDIRECT);
  for (const query of [callback('other'), 'code=c1']) await assert.rejects(session.completeSignIn(query), /does not match the one you started/);
  assert.deepEqual(w.seen.exchanged, []);
  await session.completeSignIn(callback(state));
  assert.equal(session.mode, 'oauth');
  await session.completeSignIn(callback(state));
  assert.deepEqual(w.seen.exchanged, ['c1']);
});

test('a callback without an issuer is refused only when the server says it sends one', async () => {
  for (const issuerRequired of [true, false]) {
    const w = world();
    w.calls.discover = async (origin) => ({ ...endpoints(origin), issuerRequired });
    const session = await w.open();
    const { state } = await session.beginSignIn(REDIRECT);
    await assert.rejects(session.completeSignIn(callback(state, { iss: 'https://evil.example.com' })), { message: SIGN_IN_TEXT.mismatch });
    const withoutIssuer = new URLSearchParams({ state, code: 'c1' }).toString();
    if (issuerRequired) {
      await assert.rejects(session.completeSignIn(withoutIssuer), { message: SIGN_IN_TEXT.mismatch });
      assert.deepEqual(w.seen.exchanged, []);
      await session.completeSignIn(callback(state));
    } else {
      await session.completeSignIn(withoutIssuer);
    }
    assert.equal(session.mode, 'oauth');
    assert.deepEqual(w.seen.exchanged, ['c1']);
  }
});

test('a wrong issuer and a changed server are refused before the code is sent', async () => {
  const w = world();
  const session = await w.open();
  const { state } = await session.beginSignIn(REDIRECT);
  await assert.rejects(session.completeSignIn(callback(state, { iss: 'https://evil.example.com' })), /does not match/);
  w.state.origin = 'https://other.example.com';
  await assert.rejects(session.completeSignIn(callback(state)), /does not match/);
  assert.deepEqual(w.seen.exchanged, []);
});

test('an expired pending sign-in is not completed', async () => {
  const w = world();
  const session = await w.open();
  const { state } = await session.beginSignIn(REDIRECT);
  w.clock.now += 11 * 60_000;
  await assert.rejects(session.completeSignIn(callback(state)), /Sign-in was not completed/);
  assert.equal(w.data.has(PENDING_SECRET), false);
});

test('the wait ends when the browser never returns or the person cancels', async () => {
  const w = world();
  const session = await w.open();
  assert.equal(await session.waitForSignIn((await session.beginSignIn(REDIRECT)).state, new AbortController().signal), 'expired');
  const controller = new AbortController();
  controller.abort();
  assert.equal(await session.waitForSignIn((await session.beginSignIn(REDIRECT)).state, controller.signal), 'stopped');
  assert.equal(w.data.has(PENDING_SECRET), false);
});

test('a refused consent says so and changes nothing', async () => {
  const w = world();
  w.data.set(API_KEY_SECRET, 'fr_key');
  const session = await w.open();
  const { state } = await session.beginSignIn(REDIRECT);
  await assert.rejects(session.completeSignIn(new URLSearchParams({ state, iss: ORIGIN, error: 'access_denied' }).toString()), /You did not allow the connection/);
  assert.equal(session.apiKey, 'fr_key');
  assert.equal(w.data.has(PENDING_SECRET), false);
});

test('a network error during the exchange keeps the link usable', async () => {
  const w = world();
  const session = await w.open();
  const { state } = await session.beginSignIn(REDIRECT);
  const { exchangeCode } = w.calls;
  w.calls.exchangeCode = () => Promise.reject(new FlowRelayApiError('offline', 0));
  await assert.rejects(session.completeSignIn(callback(state)), /offline/);
  w.calls.exchangeCode = exchangeCode;
  await session.completeSignIn(callback(state));
  assert.equal(session.mode, 'oauth');
});

test('signing in again ends the previous grant', async () => {
  const w = world();
  w.seed();
  const session = await w.open();
  await session.completeSignIn(callback((await session.beginSignIn(REDIRECT)).state));
  assert.deepEqual(w.seen.revoked, [`${ORIGIN} frr_old`]);
  assert.equal(w.stored()?.accessToken, 'fr_first');
});

test('a fresh token is used as it is and a token near its end is renewed once', async () => {
  const w = world();
  w.seed();
  const session = await w.open();
  assert.equal(await session.source!.token(ORIGIN), 'fr_old');
  w.clock.now += HOUR - 60_000;
  assert.deepEqual(await Promise.all([1, 2, 3].map(() => session.source!.token(ORIGIN))), ['fr_next', 'fr_next', 'fr_next']);
  assert.deepEqual(w.seen.refreshed, ['frr_old']);
  assert.equal(w.stored()?.id, 'g1');
  assert.equal(w.data.has(LEASE_SECRET), false);
});

test('two windows renewing at once send one request', async () => {
  const w = world();
  w.seed();
  const [a, b] = [await w.open(), await w.open()];
  assert.deepEqual(await Promise.all([a.source!.token(ORIGIN, 'fr_old'), b.source!.token(ORIGIN, 'fr_old')]), ['fr_next', 'fr_next']);
  assert.deepEqual(w.seen.refreshed, ['frr_old']);
});

test('a lease left by a closed window expires', async () => {
  const w = world();
  w.seed();
  const session = await w.open();
  w.data.set(LEASE_SECRET, JSON.stringify({ owner: 'gone', expiresAt: w.clock.now + 30_000 }));
  const started = w.clock.now;
  assert.equal(await session.source!.token(ORIGIN, 'fr_old'), 'fr_next');
  assert.ok(w.clock.now - started >= 30_000);
});

test('a refusal after the stored tokens changed uses the new ones and keeps the sign-in', async () => {
  for (const next of [{ accessToken: 'fr_b', refreshToken: 'frr_b' }, { accessToken: 'fr_b', refreshToken: 'frr_b', expiresAt: 0 }]) {
    const w = world();
    w.seed();
    const session = await w.open();
    w.calls.refreshTokens = async (_origin, refreshToken) => {
      w.seen.refreshed.push(refreshToken);
      if (refreshToken !== 'frr_old') return tokenSet('next');
      w.seed(next);
      return null;
    };
    assert.equal(await session.source!.token(ORIGIN, 'fr_old'), 'expiresAt' in next ? 'fr_next' : 'fr_b');
    assert.equal(session.mode, 'oauth');
  }
});

test('invalid_grant with unchanged tokens signs out in every window', async () => {
  const w = world();
  w.seed();
  const [a, b] = [await w.open(), await w.open()];
  let changes = 0;
  a.onChange(() => (changes += 1));
  w.calls.refreshTokens = async () => null;
  await assert.rejects(a.source!.token(ORIGIN, 'fr_old'), needsSignIn);
  await flush();
  assert.deepEqual([a.mode, b.mode, changes], ['none', 'none', 1]);
  assert.equal(w.data.size, 0);
});

test('offline, a rate limit and a server error never sign out', async () => {
  for (const status of [0, 429, 503]) {
    const w = world();
    w.seed({ expiresAt: w.clock.now + 60_000 });
    const session = await w.open();
    w.calls.refreshTokens = () => Promise.reject(new FlowRelayApiError('later', status));
    assert.equal(await session.source!.token(ORIGIN), 'fr_old');
    await assert.rejects(session.source!.token(ORIGIN, 'fr_old'), /later/);
    w.clock.now += HOUR;
    await assert.rejects(session.source!.token(ORIGIN), /later/);
    assert.equal(session.mode, 'oauth');
    assert.equal(w.stored()?.refreshToken, 'frr_old');
    assert.equal(w.data.has(LEASE_SECRET), false);
  }
});

test('sign-out clears this device even when the server does not confirm it', async () => {
  const w = world();
  w.seed();
  w.data.set(PENDING_SECRET, '{}');
  w.data.set(LEASE_SECRET, '{}');
  const session = await w.open();
  w.calls.revokeToken = async () => false;
  assert.equal(await session.signOut(), false);
  assert.equal(session.mode, 'none');
  assert.equal(w.data.size, 0);
});

test('a renewal that ends after a sign-out elsewhere does not bring the session back', async () => {
  const w = world();
  w.seed();
  const session = await w.open();
  w.calls.refreshTokens = async () => {
    w.data.delete(OAUTH_SECRET);
    return tokenSet('next');
  };
  await assert.rejects(session.source!.token(ORIGIN, 'fr_old'), needsSignIn);
  assert.equal(w.stored(), null);
  assert.equal(session.mode, 'none');
  assert.deepEqual(w.seen.revoked, [`${ORIGIN} frr_next`]);
});

test('tokens never go to another server', async () => {
  const w = world();
  w.seed();
  const session = await w.open();
  const source = session.source!;
  await assert.rejects(source.token('https://other.example.com'), needsSignIn);
  w.state.origin = 'https://other.example.com';
  await session.load();
  assert.equal(session.source, null);
  await assert.rejects(source.token('https://other.example.com', 'fr_old'), needsSignIn);
  assert.deepEqual(w.seen.refreshed, []);
  w.state.origin = ORIGIN;
  await session.load();
  assert.equal(session.mode, 'oauth');
});

test('setting an API key signs out first', async () => {
  const w = world();
  w.seed();
  const session = await w.open();
  assert.equal(await session.useApiKey('fr_key'), true);
  assert.deepEqual(w.seen.revoked, [`${ORIGIN} frr_old`]);
  assert.deepEqual([...w.data], [[API_KEY_SECRET, 'fr_key']]);
  assert.equal(await session.source!.token(ORIGIN), 'fr_key');
});

test('a refusal says what the credential misses', () => {
  const readOnly = ['mcp:read'];
  assert.match(refusal(accessOf('oauth', readOnly), 'generate') ?? '', /keep Generate ticked/);
  assert.match(refusal(accessOf('key', readOnly), 'write') ?? '', /Set a key that can write/);
  assert.match(refusal(accessOf('key', ['mcp:read', 'mcp:write', 'mcp:ai']), 'account') ?? '', /an API key works on one/);
  assert.equal(refusal(accessOf('oauth', readOnly), 'account'), null);
  assert.equal(refusal(accessOf('oauth', ['mcp:read', 'mcp:ai']), 'generate'), null);
});

test('every guarded command is hidden by the same rule in the palette', () => {
  const root = join(__dirname, '..');
  const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as {
    contributes: { commands: { command: string }[]; menus: { commandPalette: { command: string; when: string }[] } };
  };
  const source = readFileSync(join(root, 'src', 'extension.ts'), 'utf8');
  const when = new Map(manifest.contributes.menus.commandPalette.map((entry) => [entry.command, entry.when]));
  const clause: Record<string, string> = {
    generate: 'flowrelay.auth == none || flowrelay.canGenerate',
    write: 'flowrelay.auth == none || flowrelay.canWrite',
    account: 'flowrelay.auth == oauth',
  };
  const guarded = source.split("registerCommand('").slice(1).flatMap((block) => {
    const need = block.match(/if \(!allowed\('(\w+)'\)\) return;/)?.[1];
    return need ? [[block.slice(0, block.indexOf("'")), need]] : [];
  });
  assert.equal(guarded.length, 19);
  for (const [command, need] of guarded) assert.equal(when.get(command), clause[need], command);
  for (const { command } of manifest.contributes.commands) assert.ok(source.includes(`registerCommand('${command}'`), command);
});
