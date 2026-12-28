/**
 * @license
 * Flow Relay OAuth sign-in flow
 * Copyright (c) 2026 Adriano Sorbello (atrisorb) <https://github.com/atrisorb>
 * Licensed under GNU Affero General Public License v3.0 or later (AGPL-3.0-or-later)
 */

import { createHash, randomBytes, timingSafeEqual } from 'crypto';
import { FlowRelayApiError, sendRequest, unreadableMessage } from './api';

export const OAUTH_CLIENT_ID = 'flowrelay-vscode';

export const OAUTH_REDIRECT_URIS = [
  'vscode://flowrelay.flowrelay/auth',
  'vscode-insiders://flowrelay.flowrelay/auth',
  'vscodium://flowrelay.flowrelay/auth',
  'cursor://flowrelay.flowrelay/auth',
  'windsurf://flowrelay.flowrelay/auth',
  'antigravity-ide://flowrelay.flowrelay/auth',
] as const;

export const OAUTH_SCOPES = ['mcp:read', 'mcp:write', 'mcp:ai'] as const;

export const SIGN_IN_TEXT = {
  incomplete: 'Sign-in was not completed. Run Flow Relay: Sign In to try again.',
  denied: 'You did not allow the connection. Nothing was changed.',
  mismatch: 'This sign-in link does not match the one you started. Sign in again.',
  unsupported: 'This editor cannot receive the Flow Relay sign-in from the browser, so connect with an API key.',
} as const;

// A rotated refresh token is accepted again for 30 seconds only: two attempts and the pause must fit in it.
const TOKEN_TIMEOUT_MS = 8_000;
const RETRY_DELAY_MS = 1_000;

export interface OAuthEndpoints {
  issuer: string;
  authorization: string;
  token: string;
  revocation: string;
  issuerRequired: boolean;
}

export interface TokenSet {
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
  scopes: string[] | null;
}

export function redirectFor(uriScheme: string): string | null {
  return OAUTH_REDIRECT_URIS.find((uri) => uri === `${uriScheme}://flowrelay.flowrelay/auth`) ?? null;
}

export function challengeFor(verifier: string): string {
  return createHash('sha256').update(verifier).digest('base64url');
}

export function randomToken(): string {
  return randomBytes(32).toString('base64url');
}

export function sameSecret(a: string, b: string): boolean {
  const digest = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(a), digest(b));
}

export function parseJson(raw: string | undefined): Record<string, unknown> | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function originOf(value: string): string | null {
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

export async function discover(origin: string): Promise<OAuthEndpoints> {
  const { status, data } = await sendRequest(new URL('/.well-known/oauth-authorization-server', origin), {
    method: 'GET',
    headers: { Accept: 'application/json' },
    timeoutMs: TOKEN_TIMEOUT_MS,
  });
  if (status >= 400) throw serverFailure(status);
  const doc = parseJson(data);
  const endpoint = (name: string): string => {
    const value = doc?.[name];
    if (typeof value !== 'string') throw new FlowRelayApiError(unreadableMessage(status), status);
    if (originOf(value) !== origin) {
      throw new FlowRelayApiError(`The sign-in service of ${origin} belongs to another address. Check the "flowrelay.apiBaseUrl" setting.`, status);
    }
    return value;
  };
  return {
    issuer: endpoint('issuer'),
    authorization: endpoint('authorization_endpoint'),
    token: endpoint('token_endpoint'),
    revocation: endpoint('revocation_endpoint'),
    issuerRequired: doc?.authorization_response_iss_parameter_supported === true,
  };
}

export function authorizationUrl(endpoints: OAuthEndpoints, input: { redirect: string; state: string; verifier: string }): string {
  const url = new URL(endpoints.authorization);
  url.search = new URLSearchParams({
    response_type: 'code',
    client_id: OAUTH_CLIENT_ID,
    redirect_uri: input.redirect,
    state: input.state,
    code_challenge: challengeFor(input.verifier),
    code_challenge_method: 'S256',
    scope: OAUTH_SCOPES.join(' '),
  }).toString();
  return url.toString();
}

function serverFailure(status: number): FlowRelayApiError {
  if (status === 429) return new FlowRelayApiError('Flow Relay answered 429. Too many requests: wait a minute and retry.', status);
  return new FlowRelayApiError(`Flow Relay answered ${status} while signing in. Retry in a minute.`, status);
}

function postForm(url: string, form: Record<string, string>): Promise<{ status: number; data: string }> {
  return sendRequest(new URL(url), {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    payload: new URLSearchParams(form).toString(),
    timeoutMs: TOKEN_TIMEOUT_MS,
  });
}

async function requestTokens(endpoint: string, form: Record<string, string>): Promise<TokenSet | null> {
  const { status, data } = await postForm(endpoint, { ...form, client_id: OAUTH_CLIENT_ID });
  const body = parseJson(data);
  if (status >= 400) {
    if (body?.error === 'invalid_grant') return null;
    throw serverFailure(status);
  }
  if (typeof body?.access_token !== 'string' || typeof body.refresh_token !== 'string' || typeof body.expires_in !== 'number') {
    throw new FlowRelayApiError(unreadableMessage(status), status);
  }
  return {
    accessToken: body.access_token,
    refreshToken: body.refresh_token,
    expiresInSeconds: body.expires_in,
    scopes: typeof body.scope === 'string' ? body.scope.split(' ').filter(Boolean) : null,
  };
}

export async function exchangeCode(
  endpoints: OAuthEndpoints,
  input: { code: string; redirect: string; verifier: string },
): Promise<TokenSet | null> {
  return requestTokens(endpoints.token, {
    grant_type: 'authorization_code',
    code: input.code,
    redirect_uri: input.redirect,
    code_verifier: input.verifier,
  });
}

function answerWasLost(err: unknown): boolean {
  return err instanceof FlowRelayApiError && (err.status < 400 || err.status >= 500);
}

export async function refreshTokens(origin: string, refreshToken: string): Promise<TokenSet | null> {
  const { token } = await discover(origin);
  const ask = () => requestTokens(token, { grant_type: 'refresh_token', refresh_token: refreshToken });
  try {
    return await ask();
  } catch (err) {
    if (!answerWasLost(err)) throw err;
  }
  await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
  return ask();
}

export async function revokeToken(origin: string, refreshToken: string): Promise<boolean> {
  try {
    const { revocation } = await discover(origin);
    const { status } = await postForm(revocation, { token: refreshToken, client_id: OAUTH_CLIENT_ID });
    return status === 200;
  } catch {
    return false;
  }
}
