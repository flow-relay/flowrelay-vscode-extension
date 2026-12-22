import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer, type ServerResponse } from 'node:http';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { FlowRelayAPI, jobFailureText, type AiJob } from '../src/api';

async function withApi(answer: (res: ServerResponse, call: number) => void, run: (api: FlowRelayAPI) => Promise<void>) {
  let calls = 0;
  const server = createServer((_req, res) => answer(res, ++calls));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    await run(new FlowRelayAPI('fr_test', `http://127.0.0.1:${(server.address() as AddressInfo).port}`));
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
