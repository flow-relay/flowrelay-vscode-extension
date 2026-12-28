/**
 * @license
 * Flow Relay access of the active credential
 * Copyright (c) 2026 Adriano Sorbello (atrisorb) <https://github.com/atrisorb>
 * Licensed under GNU Affero General Public License v3.0 or later (AGPL-3.0-or-later)
 */

export type AuthMode = 'none' | 'key' | 'oauth';
export type Need = 'generate' | 'write' | 'account';

export interface Access {
  mode: AuthMode;
  canGenerate: boolean;
  canWrite: boolean;
}

export const NO_ACCESS: Access = { mode: 'none', canGenerate: false, canWrite: false };

export function accessOf(mode: AuthMode, scopes: readonly string[]): Access {
  if (mode === 'none') return NO_ACCESS;
  return { mode, canGenerate: scopes.includes('mcp:ai'), canWrite: scopes.includes('mcp:write') };
}

export function refusal(access: Access, need: Need): string | null {
  const key = access.mode === 'key';
  if (need === 'account') {
    return key ? 'This view covers more than one project and an API key works on one. Sign in to open it here, or open it on flowrelay.it.' : null;
  }
  if (need === 'generate' ? access.canGenerate : access.canWrite) return null;
  if (need === 'generate') {
    return key
      ? 'This API key does not allow generating or asking. Set a key with full access.'
      : 'You did not allow this editor to generate or ask. Sign in again and keep Generate ticked.';
  }
  return key
    ? 'This API key does not allow changes. Set a key that can write.'
    : 'You did not allow this editor to make changes. Sign in again and keep Change ticked.';
}
