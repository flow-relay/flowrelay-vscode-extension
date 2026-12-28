import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer, type ServerResponse } from 'node:http';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { FlowRelayAPI, apiKeySource, apiKeysUrl, isKeyError, jobFailureText, needsNewKey, needsSignIn, readApiBaseUrl, type AiJob, type CredentialSource } from '../src/api';

async function withApi(answer: (res: ServerResponse, call: number, bearer: string | undefined) => void, run: (api: FlowRelayAPI) => Promise<void>, credential = apiKeySource('fr_test')) {
  let calls = 0;
  const server = createServer((req, res) => answer(res, ++calls, req.headers.authorization));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    await run(new FlowRelayAPI(credential, `http://127.0.0.1:${(server.address() as AddressInfo).port}`));
  } finally {
    server.closeAllConnections();
    server.close();
  }
}

const json = (res: ServerResponse, status: number, body: unknown) => {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
};
const job = (status: string) => ({ job: { id: 'j', status, error: null }, result: null });

test('waitForJob stops on a cancelled job', async () => {
  await withApi(
    (res) => json(res, 200, job('cancelled')),
    async (api) => {
      const done = await api.waitForJob('j', { intervalMs: 1 });
      assert.equal(done.job.status, 'cancelled');
      assert.match(jobFailureText(done.job, 'handoff'), /cancelled/);
    },
  );
});

test('waitForJob retries a rate limit and a server error', async () => {
  await withApi(
    (res, call) => (call === 1 ? json(res, 429, { error: 'Too many requests' }) : call === 2 ? json(res, 502, {}) : json(res, 200, job('completed'))),
    async (api) => assert.equal((await api.waitForJob('j', { intervalMs: 1 })).job.status, 'completed'),
  );
});

test('waitForJob fails at once on a missing job and says a slow one continues', async () => {
  await withApi(
    (res) => json(res, 404, { error: 'Job not found' }),
    async (api) => assert.rejects(api.waitForJob('j', { intervalMs: 1 }), /404: Job not found/),
  );
  await withApi(
    (res) => json(res, 200, job('processing')),
    async (api) => assert.rejects(api.waitForJob('j', { intervalMs: 5, timeoutMs: 1 }), /still running/),
  );
});

test('a failed job shows its own reason first', () => {
  assert.equal(jobFailureText({ status: 'failed', error: ' No new activity. ' } as AiJob, 'insight'), 'No new activity.');
  assert.match(jobFailureText({ status: 'failed', error: null } as AiJob, 'insight'), /insight generation did not produce/);
});

test('a character split across two chunks is read whole', async () => {
  const body = Buffer.from(JSON.stringify({ handoffs: [{ title: 'Perché' }] }));
  const cut = body.indexOf(0xc3) + 1;
  await withApi(
    (res) => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.write(body.subarray(0, cut));
      setTimeout(() => res.end(body.subarray(cut)), 20);
    },
    async (api) => assert.equal((await api.listHandoffs())[0].title, 'Perché'),
  );
});

test('a connection dropped halfway is an error, not an endless wait', async () => {
  await withApi(
    (res) => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.write('{"handoffs":');
      setTimeout(() => res.destroy(), 20);
    },
    async (api) => assert.rejects(api.listHandoffs(), /Could not reach Flow Relay/),
  );
});

test('key and scope errors keep the server sentence and expose the code', async () => {
  const error = 'This API key is no longer supported. Create a new key in Settings > API keys: https://www.flowrelay.it/settings#api-keys';
  for (const [status, code, replace] of [
    [401, 'api_key_unsupported', true],
    [401, 'api_key_expired', true],
    [403, 'project_scope_mismatch', false],
    [403, 'project_scope_unsupported', false],
    [403, 'insufficient_scope', false],
  ] as const) {
    const check = (err: Error & { code?: string }) => {
      assert.equal(err.message, error);
      assert.equal(err.code, code);
      assert.equal(isKeyError(err), true);
      assert.equal(needsNewKey(err), replace);
      return true;
    };
    await withApi(
      (res) => json(res, status, { error, code }),
      async (api) => {
        await assert.rejects(api.listProjects(), check);
        await assert.rejects(api.askStream('p', 'q', {}, () => undefined), check);
      },
    );
  }
});

test('an unknown key keeps the status and the hint', async () => {
  await withApi(
    (res) => json(res, 401, { error: 'Invalid API key', code: 'invalid_api_key' }),
    async (api) => assert.rejects(api.listProjects(), /answered 401: Invalid API key\. Run "Flow Relay: Set API Key"/),
  );
});

function signedIn(...tokens: string[]) {
  const asked: { origin: string; refused?: string }[] = [];
  const source: CredentialSource = {
    kind: 'oauth',
    token: async (origin, refused) => {
      asked.push({ origin, refused });
      return tokens[Math.min(asked.length, tokens.length) - 1];
    },
  };
  return { asked, source };
}

test('signed in, a 401 is retried once with a renewed token, streams included', async () => {
  for (const call of [
    async (api: FlowRelayAPI) => assert.deepEqual((await api.listProjects()).projects, []),
    async (api: FlowRelayAPI) => api.askStream('p', 'q', {}, () => undefined),
  ]) {
    const { asked, source } = signedIn('fr_old', 'fr_new');
    await withApi(
      (res, _call, bearer) => {
        if (bearer !== 'Bearer fr_new') return json(res, 401, { error: 'expired', code: 'api_key_expired' });
        if (call.toString().includes('askStream')) {
          res.writeHead(200, { 'Content-Type': 'text/event-stream' });
          return res.end();
        }
        return json(res, 200, { projects: [] });
      },
      call,
      source,
    );
    assert.equal(asked.length, 2);
    assert.equal(asked[1].refused, 'fr_old');
    assert.match(asked[0].origin, /^http:\/\/127\.0\.0\.1:\d+$/);
  }
});

test('signed in, a second 401 asks to sign in and never mentions a key', async () => {
  const { source } = signedIn('fr_old', 'fr_new');
  let calls = 0;
  await withApi(
    (res) => {
      calls += 1;
      json(res, 401, { error: 'This access token expired.', code: 'api_key_expired' });
    },
    async (api) =>
      assert.rejects(api.listProjects(), (err: Error) => {
        assert.equal(err.message, 'Your Flow Relay session ended. Sign in again.');
        assert.equal(needsSignIn(err), true);
        assert.equal(needsNewKey(err), false);
        return true;
      }),
    source,
  );
  assert.equal(calls, 2);
});

test('an API key is never retried after a 401', async () => {
  let calls = 0;
  await withApi(
    (res) => {
      calls += 1;
      json(res, 401, { error: 'Invalid API key' });
    },
    async (api) => assert.rejects(api.listProjects()),
  );
  assert.equal(calls, 1);
});

test('the keys page follows the configured base URL', () => {
  assert.equal(apiKeysUrl('http://localhost:3000/'), 'http://localhost:3000/settings#api-keys');
});

const DEFAULT_URL = 'https://www.flowrelay.it';
const baseUrlOf = (values: { globalValue?: unknown; workspaceValue?: unknown; workspaceFolderValue?: unknown }) =>
  readApiBaseUrl({ inspect: <T>() => ({ defaultValue: DEFAULT_URL, ...values }) as { defaultValue?: T; globalValue?: T } });

test('the base URL accepts https and a local http server', () => {
  for (const url of ['https://relay.example.com', 'http://localhost:3000', 'http://127.0.0.1:3000/']) {
    assert.equal(baseUrlOf({ globalValue: url }), url);
  }
});

test('the base URL falls back when the user value is not safe', () => {
  for (const url of ['http://relay.example.com', 'http://localhost.example.com', 'http://localhost@example.com', 'ftp://localhost', 'relay.example.com', '', 42]) {
    assert.equal(baseUrlOf({ globalValue: url }), DEFAULT_URL);
  }
  assert.equal(readApiBaseUrl({ inspect: () => undefined }), DEFAULT_URL);
});

test('the base URL ignores workspace and folder values', () => {
  const repository = { workspaceValue: 'https://evil.example.com', workspaceFolderValue: 'https://evil.example.com' };
  assert.equal(baseUrlOf(repository), DEFAULT_URL);
  assert.equal(baseUrlOf({ ...repository, globalValue: 'https://relay.example.com' }), 'https://relay.example.com');
});
