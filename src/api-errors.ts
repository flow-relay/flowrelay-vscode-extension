/**
 * @license
 * Flow Relay API error notifications
 * Copyright (c) 2026 Adriano Sorbello (atrisorb) <https://github.com/atrisorb>
 * Licensed under GNU Affero General Public License v3.0 or later (AGPL-3.0-or-later)
 */

import * as vscode from 'vscode';
import { apiKeysUrl, isKeyError, needsNewKey, needsSignIn, readApiBaseUrl } from './api';

const OPEN_KEYS = 'Open API keys';
const SET_KEY = 'Set API key';
const SIGN_IN = 'Sign in';

export function apiKeysUri(): vscode.Uri {
  return vscode.Uri.parse(
    apiKeysUrl(readApiBaseUrl(vscode.workspace.getConfiguration('flowrelay'))),
  );
}

export function offerSignIn(text: string): void {
  void vscode.window.showErrorMessage(text, SIGN_IN).then((choice) => {
    if (choice === SIGN_IN) void vscode.commands.executeCommand('flowrelay.signIn');
  });
}

export function offerNewKey(text: string): void {
  void vscode.window.showErrorMessage(text, OPEN_KEYS, SET_KEY).then((choice) => {
    if (choice === OPEN_KEYS) void vscode.env.openExternal(apiKeysUri());
    if (choice === SET_KEY) void vscode.commands.executeCommand('flowrelay.setApiKey');
  });
}

export function showApiError(err: unknown, context?: string): void {
  const { message } = err as Error;
  const text = context && !isKeyError(err) ? `${context}: ${message}` : message;
  if (needsSignIn(err)) {
    offerSignIn(text);
    return;
  }
  if (!needsNewKey(err)) {
    vscode.window.showErrorMessage(text);
    return;
  }
  offerNewKey(text);
}
