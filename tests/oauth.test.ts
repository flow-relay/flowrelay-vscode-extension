import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer, type ServerResponse } from 'node:http';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import {
  OAUTH_REDIRECT_URIS,
  authorizationUrl,
  challengeFor,
  discover,
  exchangeCode,
  randomToken,
  redirectFor,
  refreshTokens,
  revokeToken,
  sameSecret,
} from '../src/oauth';

type Form = Record<string, string>;

async function withServer(
  answer: (path: string, form: Form, res: ServerResponse) => void,
  run: (origin: string) => Promise<void>,
  metadata: Record<string, unknown> = {},
) {
  let origin = '';
  const server = createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      if (req.url === '/.well-known/oauth-authorization-server') {
        return json(res, 200, {
          issuer: origin,
          authorization_endpoint: `${origin}/oauth/authorize`,
          token_endpoint: `${origin}/api/oauth/token`,
          revocation_endpoint: `${origin}/api/oauth/revoke`,
          ...metadata,
        });
      }
      return answer(req.url ?? '', Object.fromEntries(new URLSearchParams(body)), res);
    });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    await run(origin);
  } finally {
    server.closeAllConnections();
    server.close();
  }
}

const json = (res: ServerResponse, status: number, body: unknown) => {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
};
const TOKENS = { access_token: 'fr_a', token_type: 'Bearer', expires_in: 86400, refresh_token: 'frr_a', scope: 'mcp:read mcp:ai' };

test('the challenge is the S256 of a verifier of legal length', () => {
  const verifier = randomToken();
  assert.match(verifier, /^[A-Za-z0-9_-]{43}$/);
  assert.notEqual(verifier, randomToken());
  assert.equal(challengeFor(verifier), createHash('sha256').update(verifier).digest('base64url'));
  assert.equal(challengeFor('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'), 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
});

test('only the editors the server knows get a redirect', () => {
  for (const uri of OAUTH_REDIRECT_URIS) assert.equal(redirectFor(uri.split(':')[0]), uri);
  for (const scheme of ['code-oss', 'https', '', 'VSCODE']) assert.equal(redirectFor(scheme), null);
});

test('secrets compare by value whatever their length', () => {
  assert.equal(sameSecret('abc', 'abc'), true);
  assert.equal(sameSecret('abc', 'abd'), false);
  assert.equal(sameSecret('abc', ''), false);
});

test('the authorization URL survives the decoding an editor applies to a link', async () => {
  await withServer(
    () => undefined,
    async (origin) => {
      const verifier = randomToken();
      const url = new URL(authorizationUrl(await discover(origin), { redirect: OAUTH_REDIRECT_URIS[0], state: 'st-ate', verifier }));
      for (const search of [url.search.slice(1), decodeURIComponent(url.search.slice(1))]) {
        assert.deepEqual(Object.fromEntries(new URLSearchParams(search)), {
          response_type: 'code',
          client_id: 'flowrelay-vscode',
          redirect_uri: 'vscode://flowrelay.flowrelay/auth',
          state: 'st-ate',
          code_challenge: challengeFor(verifier),
          code_challenge_method: 'S256',
          scope: 'mcp:read mcp:write mcp:ai',
        });
      }
      assert.equal(url.href.includes(verifier), false);
    },
  );
});

test('metadata that names another host is refused', async () => {
  for (const name of ['issuer', 'authorization_endpoint', 'token_endpoint', 'revocation_endpoint']) {
    await withServer(
      () => undefined,
      async (origin) => assert.rejects(discover(origin), /belongs to another address/),
      { [name]: 'https://evil.example.com/x' },
    );
  }
});

test('the issuer is required in the callback only when the metadata advertises it', async () => {
  for (const [metadata, expected] of [
    [{ authorization_response_iss_parameter_supported: true }, true],
    [{ authorization_response_iss_parameter_supported: false }, false],
    [{}, false],
  ] as const) {
    await withServer(
      () => undefined,
      async (origin) => assert.equal((await discover(origin)).issuerRequired, expected),
      metadata,
    );
  }
});

test('the exchange sends the verifier and reads what was granted', async () => {
  await withServer(
    (path, form, res) => {
      assert.equal(path, '/api/oauth/token');
      assert.deepEqual(form, { grant_type: 'authorization_code', code: 'c', redirect_uri: 'r', code_verifier: 'v', client_id: 'flowrelay-vscode' });
      json(res, 200, TOKENS);
    },
    async (origin) =>
      assert.deepEqual(await exchangeCode(await discover(origin), { code: 'c', redirect: 'r', verifier: 'v' }), {
        accessToken: 'fr_a',
        refreshToken: 'frr_a',
        expiresInSeconds: 86400,
        scopes: ['mcp:read', 'mcp:ai'],
      }),
  );
});

test('a refresh repeats once when the answer is lost, so the new tokens are not', async () => {
  let calls = 0;
  await withServer(
    (_path, form, res) => {
      assert.equal(form.refresh_token, 'frr_old');
      calls += 1;
      if (calls === 1) res.destroy();
      else json(res, 200, TOKENS);
    },
    async (origin) => assert.equal((await refreshTokens(origin, 'frr_old'))?.accessToken, 'fr_a'),
  );
  assert.equal(calls, 2);
});

test('invalid_grant is null, a rate limit and a server error throw without the token', async () => {
  await withServer(
    (_path, _form, res) => json(res, 400, { error: 'invalid_grant' }),
    async (origin) => assert.equal(await refreshTokens(origin, 'frr_old'), null),
  );
  for (const status of [429, 503]) {
    await withServer(
      (_path, _form, res) => json(res, status, { error: 'x' }),
      async (origin) =>
        assert.rejects(refreshTokens(origin, 'frr_old'), (err: Error & { status?: number }) => {
          assert.equal(err.status, status);
          assert.equal(err.message.includes('frr_old'), false);
          return true;
        }),
    );
  }
});

test('revoke says whether the server confirmed it', async () => {
  for (const [status, confirmed] of [[200, true], [503, false], [429, false]] as const) {
    await withServer(
      (path, form, res) => {
        assert.equal(path, '/api/oauth/revoke');
        assert.equal(form.token, 'frr_a');
        json(res, status, {});
      },
      async (origin) => assert.equal(await revokeToken(origin, 'frr_a'), confirmed),
    );
  }
  assert.equal(await revokeToken('http://127.0.0.1:1', 'frr_a'), false);
});
