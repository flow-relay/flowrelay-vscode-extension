/**
 * @license
 * Flow Relay VS Code Extension API Client
 * Copyright (c) 2026 Adriano Sorbello (atrisorb) <https://github.com/atrisorb>
 * Licensed under GNU Affero General Public License v3.0 or later (AGPL-3.0-or-later)
 */

import * as https from 'https';
import * as http from 'http';
import { SseParser, parseAskEvent, type AskEvent, type AskTierChoice } from './ask-stream';

export type AccountType = 'personal' | 'business';
export type AccessRole = 'owner' | 'admin' | 'member';

export interface TenantOrganization {
  id: string;
  name: string;
  slug: string;
  role: 'admin' | 'member';
  is_temporary_admin: boolean;
}

export interface TenantProject {
  id: string;
  name: string;
  slug: string;
  key?: string | null;
  description: string;
  organization_id: string | null;
  organization_name: string | null;
  organization_slug: string | null;
  project_type: 'personal' | 'organization';
  access_role: AccessRole;
  created_at: string;
  updated_at: string;
}

export interface TenantAccess {
  kind: 'api_key' | 'oauth' | 'session';
  project_id: string | null;
  scopes: string[];
}

export interface TenantContext {
  access?: TenantAccess;
  account_type: AccountType;
  organizations: TenantOrganization[];
  projects: TenantProject[];
}

export interface Handoff {
  id: string;
  user_id: string;
  project_id: string | null;
  project_name?: string | null;
  scope_type?: 'personal' | 'project';
  title: string;
  summary: string;
  status: string;
  sources: string[];
  key_changes?: string[];
  decisions: string[];
  open_questions: string[];
  next_steps: string[];
  created_at: string;
  updated_at: string;
  /** Canonical Markdown rendered server-side – identical to the dashboard copy button. */
  markdown?: string;
}

export interface Integration {
  source: string;
  workspace_id: string | null;
  workspace_name: string | null;
  connected_at: string;
  scope?: 'personal' | 'project';
  resource_type?: string | null;
  connection_status?: string | null;
  providers_connected?: number;
  last_validated_at?: string | null;
}

export interface ContextEvent {
  id: string;
  user_id?: string;
  source: string;
  event_type: string;
  title: string;
  content: string;
  created_at: string;
}

export type AiJobStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';

export interface AiJob {
  id: string;
  project_id: string;
  kind: string;
  status: AiJobStatus;
  result_kind: 'handoff' | 'insight' | null;
  result_id: string | null;
  error: string | null;
  error_code: string | null;
  error_meta: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface EarnedValue {
  currency: string;
  statusDate: string;
  baseline: number | null;
  actualsFrom: 'timesheets' | 'progress';
  plannedCostCents: number | null;
  actualCostCents: number | null;
  budgetCents: number | null;
  earnedValue: {
    budgetAtCompletionCents: number | null;
    plannedValueCents: number | null;
    earnedValueCents: number | null;
    scheduleVarianceCents: number | null;
    costVarianceCents: number | null;
    spi: number | null;
    cpi: number | null;
    tcpi: number | null;
    estimateAtCompletionCents: { cpi: number | null; budgetRate: number | null; cpiSpi: number | null };
    estimateToCompleteCents: number | null;
    varianceAtCompletionCents: number | null;
  };
}

export interface RaidEntry {
  id: string;
  number: number;
  type: 'risk' | 'assumption' | 'issue' | 'decision' | 'dependency';
  title: string;
  status: 'open' | 'monitoring' | 'closed';
  score: number | null;
  response: string;
  dueOn: string | null;
  item: string | null;
}

export interface ForecastResult {
  mode: 'schedule' | 'throughput';
  iterations: number;
  project?: { plan: string | null; target: string | null; p50: string | null; p80: string | null; p95: string | null; chance: number | null };
  milestones?: { ref: string; title: string; plan: string | null; p80: string | null; chance: number | null }[];
  critical?: { ref: string; title: string; index: number }[];
  available?: boolean;
  backlog?: number;
  weeksOfHistory?: number;
  p50?: string | null;
  p80?: string | null;
  p95?: string | null;
  chance?: number | null;
}

export interface WhatIfResult {
  explanation: string;
  changes: string[];
  left_out: string[];
  comparison: {
    projectFinish: { now: string | null; scenario: string | null; deltaWorkingDays: number | null };
    milestones: { ref: string; title: string; now: string | null; scenario: string | null; deltaWorkingDays: number | null }[];
    moved: number;
    criticalBecame: number;
    criticalLeft: number;
  } | null;
  errors: string[];
}

export interface TemplateSummary {
  id: string;
  kind: 'project' | 'item';
  name: string;
  description: string;
  itemCount: number;
}

export interface ApprovalSummary {
  id: string;
  kind: 'scope' | 'baseline';
  title: string;
  note: string;
  summary: string[];
  status: 'pending' | 'approved' | 'rejected' | 'withdrawn' | 'failed';
  requestedBy: string | null;
  decidedBy: string | null;
  decidedAt: string | null;
  decisionNote: string | null;
  createdAt: string;
}

export interface SuggestionSummary {
  id: string;
  type: 'status_change' | 'create_item' | 'dependency' | 'evidence';
  item: string | null;
  payload: Record<string, unknown>;
  forYou: boolean;
}

export interface RaidInput {
  kind: RaidEntry['type'];
  title: string;
  description?: string;
  probability?: number;
  impact?: number;
}

export interface PortfolioProject {
  id: string;
  key: string;
  name: string;
  status: string;
  programId: string | null;
  percentComplete: number | null;
  scheduledFinish: string | null;
  targetFinish: string | null;
  openRisks: number;
  nextMilestone: { ref: string; title: string; finish: string } | null;
  health: {
    verdict: 'green' | 'amber' | 'red';
    overridden: boolean;
    comment: string | null;
    slipWorkingDays: number | null;
    overdueItems: number | null;
  } | null;
}

export interface PortfolioResult {
  organizationId: string;
  projects: PortfolioProject[];
  programs: { id: string; name: string }[];
}

export interface AskCitation {
  ref: string;
  event_id: string | null;
  source?: string;
  title?: string;
  url?: string | null;
  created_at?: string;
}

export interface AskResult {
  thread_id: string;
  message_id: string;
  answer: string;
  citations: AskCitation[];
  tier: 'quick' | 'standard' | 'deep';
  credits: number;
}

export interface Digest {
  id: string;
  periodStart: string;
  periodEnd: string;
  markdown: string;
  createdAt: string;
}

export interface Insight {
  id: string;
  project_id: string;
  requested_by: string;
  kind: 'onboarding_brief' | 'cross_source_correlation' | 'architecture_insight' | 'release_notes' | 'plan_review';
  title: string;
  summary: string;
  data: Record<string, unknown>;
  model_used: string;
  token_usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
  status: string;
  related_event_ids: string[];
  created_at: string;
  updated_at?: string;
  /** Canonical Markdown rendered server-side – identical to the dashboard copy button. */
  markdown?: string;
}

export interface UntrackedResource {
  source: string;
  resource_id: string;
  resource_name: string;
  resource_type: string;
}

export interface SourceFilter {
  projects?: string[];
  eventTypes?: string[];
  branches?: string[];
  priorities?: string[];
}

export interface AvailableSourceFilter {
  projects: { id: string; label: string }[];
  eventTypes: { value: string; label: string }[];
  branches?: { value: string; label: string }[];
  branchesByProject?: Record<string, { value: string; label: string }[]>;
  defaultBranchByProject?: Record<string, string>;
  priorities: { value: string; label: string }[];
}

export type AvailableFilters = Record<string, AvailableSourceFilter>;

export interface FigmaGateInfo {
  selectable: boolean;
  region: string;
  scope: string;
  canManageResidency: boolean;
  residencyHref: string | null;
}

export type GenerateInsightResponse = {
  jobId: string;
  status: AiJobStatus;
};

export type GenerateHandoffResponse = {
  jobId: string;
  status: AiJobStatus;
};

export interface MyWorkItem {
  id: string;
  key: string;
  title: string;
  status: WorkStatus;
  blocked: boolean;
  priority: number;
  kind: string;
  percentComplete: number;
  start: string | null;
  finish: string | null;
  deadline: string | null;
  updatedAt: string;
  url: string;
  project: { id: string; name: string; timezone: string };
}

export type WorkStatus = 'backlog' | 'todo' | 'in_progress' | 'in_review' | 'done' | 'cancelled';

export interface WorkItemRef {
  id: string;
  key: string;
  title: string;
  status: WorkStatus;
  blocked: boolean;
  percentComplete: number;
  url: string;
}

const KEY_HINT = 'Run "Flow Relay: Set API Key" with an active key for your project from Settings > API keys on flowrelay.it.';

// Tool results and editor notifications are read by people and by agents: say who answered,
// with which status, what it said and what to check next.
const BARE_STATUS = /^(unauthorized|forbidden|not found|bad request|internal server error|server error|error)\.?$/i;

function apiErrorMessage(status: number, said: string | undefined): string {
  const detail = said?.trim() && !BARE_STATUS.test(said.trim()) ? said.trim().replace(/\.$/, '') : undefined;
  const base = detail ? `Flow Relay answered ${status}: ${detail}.` : `Flow Relay answered ${status}.`;
  if (status === 401) return `${base} ${KEY_HINT}`;
  if (status === 402) return detail ? base : `${base} Your plan or credits do not cover this request.`;
  if (status === 403) return detail ? base : `${base} Your account or API key has no access to this project or action.`;
  if (status === 404) return detail ? base : `${base} The requested project or item was not found or is not accessible.`;
  if (status === 422) return detail ? base : `${base} Check the project setup on flowrelay.it and retry.`;
  if (status === 429) return `${base} Too many requests: wait a minute and retry.`;
  if (status === 504 || status === 408) return `${base} The request took too long; retry, or narrow it.`;
  if (status >= 500) return `${base} The problem is on Flow Relay's side; retry in a minute, and if it persists write to support@flowrelay.it.`;
  return base;
}

export class FlowRelayApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
  }
}

export const SESSION_ENDED = 'Your Flow Relay session ended. Sign in again.';
export const SESSION_ENDED_CODE = 'session_ended';

export function sessionEnded(): FlowRelayApiError {
  return new FlowRelayApiError(SESSION_ENDED, 401, SESSION_ENDED_CODE);
}

export function needsSignIn(err: unknown): boolean {
  return errorCode(err) === SESSION_ENDED_CODE;
}

export interface CredentialSource {
  readonly kind: 'key' | 'oauth';
  token(origin: string, refused?: string): Promise<string>;
}

export function apiKeySource(key: string): CredentialSource {
  return { kind: 'key', token: async () => key };
}

const NEW_KEY_CODES = ['api_key_unsupported', 'api_key_expired'];
const KEY_CODES = [...NEW_KEY_CODES, SESSION_ENDED_CODE, 'project_scope_mismatch', 'project_scope_unsupported', 'insufficient_scope'];

function errorCode(err: unknown): string {
  return (err as { code?: string } | null)?.code ?? '';
}

export function isKeyError(err: unknown): boolean {
  return KEY_CODES.includes(errorCode(err));
}

export function needsNewKey(err: unknown): boolean {
  return NEW_KEY_CODES.includes(errorCode(err));
}

const DEFAULT_API_BASE_URL = 'https://www.flowrelay.it';

interface ApiBaseUrlConfig {
  inspect<T>(section: string): { defaultValue?: T; globalValue?: T } | undefined;
}

export function readApiBaseUrl(config: ApiBaseUrlConfig): string {
  const setting = config.inspect<string>('apiBaseUrl');
  const value = setting?.globalValue ?? setting?.defaultValue;
  if (typeof value !== 'string') return DEFAULT_API_BASE_URL;
  try {
    const { protocol, hostname } = new URL(value);
    const local = protocol === 'http:' && (hostname === 'localhost' || hostname === '127.0.0.1');
    return protocol === 'https:' || local ? value : DEFAULT_API_BASE_URL;
  } catch {
    return DEFAULT_API_BASE_URL;
  }
}

export function apiKeysUrl(baseUrl: string): string {
  return `${baseUrl.replace(/\/+$/, '')}/settings#api-keys`;
}

function responseError(status: number, data: string): FlowRelayApiError {
  let body: { error?: unknown; code?: unknown } | null = null;
  try {
    body = JSON.parse(data);
  } catch {
    body = null;
  }
  const said = typeof body?.error === 'string' ? body.error : undefined;
  const code = typeof body?.code === 'string' ? body.code : undefined;
  return new FlowRelayApiError(said && isKeyError({ code }) ? said : apiErrorMessage(status, said), status, code);
}

const MAX_POLL_INTERVAL_MS = 10_000;

function canRetryPoll(err: unknown): boolean {
  return err instanceof FlowRelayApiError && (err.status === 0 || err.status === 429 || err.status >= 500);
}

export function jobFailureText(job: AiJob, what: 'handoff' | 'insight'): string {
  if (job.status === 'cancelled') return 'The generation was cancelled. Nothing was saved or charged.';
  return job.error?.trim() || `The ${what} generation did not produce a result. Check the project setup on flowrelay.it and try again.`;
}

function isUnauthorized(err: unknown): boolean {
  return err instanceof FlowRelayApiError && err.status === 401;
}

function unreachableMessage(baseUrl: string): string {
  return `Could not reach Flow Relay at ${baseUrl}. Check the network connection and the "flowrelay.apiBaseUrl" setting.`;
}

export function unreadableMessage(status: number): string {
  return `Flow Relay sent back an answer the extension could not read (status ${status}). Check the "flowrelay.apiBaseUrl" setting.`;
}

export function sendRequest(
  url: URL,
  options: { method: string; headers: Record<string, string>; payload?: string; timeoutMs: number },
): Promise<{ status: number; data: string }> {
  return new Promise((resolve, reject) => {
    const { method, headers, payload, timeoutMs } = options;
    const mod = url.protocol === 'https:' ? https : http;
    const fail = (err: Error) =>
      reject(
        new FlowRelayApiError(
          err.message === 'Request timeout'
            ? `Flow Relay did not answer within ${Math.round(timeoutMs / 1000)} seconds (${url.origin}). Retry in a moment.`
            : unreachableMessage(url.origin),
          0,
        ),
      );
    const req = mod.request(
      url,
      { method, headers: { ...headers, ...(payload ? { 'Content-Length': Buffer.byteLength(payload).toString() } : {}) } },
      (res) => {
        let data = '';
        res.setEncoding('utf8');
        res.on('data', (chunk: string) => (data += chunk));
        res.on('error', fail);
        res.on('end', () => resolve({ status: res.statusCode ?? 0, data }));
      },
    );
    req.on('error', fail);
    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error('Request timeout'));
    });
    if (payload) req.write(payload);
    req.end();
  });
}

export class FlowRelayAPI {
  constructor(
    private credential: CredentialSource,
    private baseUrl: string,
  ) {}

  private async authorized<T>(run: (token: string) => Promise<T>): Promise<T> {
    const { origin } = new URL(this.baseUrl);
    const token = await this.credential.token(origin);
    try {
      return await run(token);
    } catch (err) {
      if (this.credential.kind !== 'oauth' || !isUnauthorized(err)) throw err;
    }
    const renewed = await this.credential.token(origin, token);
    return run(renewed).catch((err: unknown) => {
      throw isUnauthorized(err) ? sessionEnded() : err;
    });
  }

  private async request<T>(method: string, path: string, body?: unknown, timeoutMs = 30_000): Promise<{ status: number; data: T }> {
    const payload = body ? JSON.stringify(body) : undefined;
    const { status, data } = await this.authorized(async (token) => {
      const answer = await sendRequest(new URL(`/api/v1${path}`, this.baseUrl), {
        method,
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        payload,
        timeoutMs,
      });
      if (answer.status >= 400) throw responseError(answer.status, answer.data);
      return answer;
    });
    if (!data.trim()) return { status, data: {} as T };
    try {
      return { status, data: JSON.parse(data) as T };
    } catch {
      throw new FlowRelayApiError(unreadableMessage(status), status);
    }
  }

  async listProjects(): Promise<TenantContext> {
    const res = await this.request<TenantContext>('GET', '/projects');
    return res.data;
  }

  async listHandoffs(status = 'active', limit = 10, projectId?: string | null): Promise<Handoff[]> {
    const params = new URLSearchParams();
    params.set('status', status);
    params.set('limit', String(limit));
    if (projectId) params.set('project_id', projectId);

    const res = await this.request<{ handoffs: Handoff[] }>(
      'GET',
      `/handoffs?${params.toString()}`,
    );
    return res.data.handoffs;
  }

  async generateHandoff(
    sources: string[] | undefined,
    filters: Record<string, SourceFilter> | undefined,
    projectId: string,
  ): Promise<GenerateHandoffResponse> {
    const body: Record<string, unknown> = {};
    if (sources?.length) body.sources = sources;
    if (filters && Object.keys(filters).length > 0) body.filters = filters;
    body.project_id = projectId;

    const res = await this.request<GenerateHandoffResponse>(
      'POST',
      '/handoffs',
      body,
    );
    return res.data;
  }

  async listIntegrations(projectId?: string | null): Promise<Integration[]> {
    const params = new URLSearchParams();
    if (projectId) params.set('project_id', projectId);
    const suffix = params.toString();

    const res = await this.request<{ integrations: Integration[] }>(
      'GET',
      `/integrations${suffix ? `?${suffix}` : ''}`,
    );
    return res.data.integrations;
  }

  async getHandoffFilters(
    projectId: string,
  ): Promise<{ filters: AvailableFilters; figma: FigmaGateInfo | null }> {
    const res = await this.request<{ filters: AvailableFilters; figma?: FigmaGateInfo }>(
      'GET',
      `/handoffs/filters?project_id=${encodeURIComponent(projectId)}`,
    );
    return { filters: res.data.filters ?? {}, figma: res.data.figma ?? null };
  }

  async listEvents(source?: string, limit = 20, projectId?: string | null): Promise<ContextEvent[]> {
    const params = new URLSearchParams();
    if (source) params.set('source', source);
    params.set('limit', String(limit));
    if (projectId) params.set('project_id', projectId);
    const res = await this.request<{ events: ContextEvent[] }>('GET', `/events?${params}`);
    return res.data.events;
  }

  async getJob(jobId: string): Promise<{ job: AiJob; result: Handoff | Insight | null }> {
    const res = await this.request<{ job: AiJob; result: Handoff | Insight | null }>('GET', `/jobs/${jobId}`);
    return res.data;
  }

  async waitForJob(
    jobId: string,
    opts: { intervalMs?: number; timeoutMs?: number } = {},
  ): Promise<{ job: AiJob; result: Handoff | Insight | null }> {
    const timeoutMs = opts.timeoutMs ?? 180_000;
    const deadline = Date.now() + timeoutMs;
    let delay = opts.intervalMs ?? 2500;

    while (true) {
      const res = await this.getJob(jobId).catch((err: unknown) => {
        if (canRetryPoll(err)) return null;
        throw err;
      });
      if (res && res.job.status !== 'pending' && res.job.status !== 'processing') return res;
      if (Date.now() + delay > deadline) {
        throw new Error(
          `The generation is still running after ${Math.round(timeoutMs / 1000)}s and continues on Flow Relay. It will appear in the project when it is ready, so do not start it again.`,
        );
      }
      await new Promise((r) => setTimeout(r, delay));
      delay = Math.min(delay * 1.5, MAX_POLL_INTERVAL_MS);
    }
  }

  async listInsights(projectId: string, kind?: string, status = 'active', limit = 20): Promise<Insight[]> {
    const params = new URLSearchParams();
    if (kind) params.set('kind', kind);
    params.set('status', status);
    params.set('limit', String(limit));
    const res = await this.request<{ insights: Insight[] }>('GET', `/projects/${projectId}/insights?${params.toString()}`);
    return res.data.insights;
  }

  /**
   * Ask the project a question. A Deep turn can run for four minutes, so this
   * call uses its own timeout instead of the 30-second default.
   */
  async askProject(
    projectId: string,
    question: string,
    options: { tier?: 'auto' | 'quick' | 'standard' | 'deep'; threadId?: string } = {},
  ): Promise<AskResult> {
    const res = await this.request<AskResult>(
      'POST',
      `/projects/${projectId}/ask`,
      { question, tier: options.tier ?? 'auto', thread_id: options.threadId },
      300_000,
    );
    return res.data;
  }

  askStream(
    projectId: string,
    question: string,
    options: { tier?: AskTierChoice; threadId?: string | null; signal?: AbortSignal },
    onEvent: (event: AskEvent) => void,
  ): Promise<void> {
    return this.authorized((token) => this.openAskStream(token, projectId, question, options, onEvent));
  }

  private openAskStream(
    token: string,
    projectId: string,
    question: string,
    options: { tier?: AskTierChoice; threadId?: string | null; signal?: AbortSignal },
    onEvent: (event: AskEvent) => void,
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      const { signal } = options;
      if (signal?.aborted) {
        resolve();
        return;
      }
      const url = new URL(`/api/v1/projects/${encodeURIComponent(projectId)}/ask`, this.baseUrl);
      const mod = url.protocol === 'https:' ? https : http;
      const payload = JSON.stringify({ question, tier: options.tier ?? 'auto', thread_id: options.threadId ?? undefined });
      let settled = false;
      let idle = false;
      const finish = (error?: Error) => {
        if (settled) return;
        settled = true;
        signal?.removeEventListener('abort', onAbort);
        if (error) reject(error);
        else resolve();
      };
      const req = mod.request(
        url,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
            Accept: 'text/event-stream',
            'Content-Length': Buffer.byteLength(payload).toString(),
          },
        },
        (res) => {
          const status = res.statusCode ?? 0;
          res.setEncoding('utf8');
          const type = String(res.headers['content-type'] ?? '');
          if (status >= 400 || !type.includes('text/event-stream')) {
            let data = '';
            res.on('data', (chunk) => (data += chunk));
            res.on('end', () => {
              finish(
                status >= 400
                  ? responseError(status, data)
                  : new Error(unreadableMessage(status)),
              );
            });
            return;
          }
          const parser = new SseParser();
          const dispatch = (frames: ReturnType<SseParser['push']>) => {
            for (const frame of frames) {
              const event = parseAskEvent(frame);
              if (event) onEvent(event);
            }
          };
          res.on('data', (chunk: string) => dispatch(parser.push(chunk)));
          res.on('end', () => {
            dispatch(parser.flush());
            finish();
          });
          res.on('error', () => finish(signal?.aborted ? undefined : new Error(idle ? `Flow Relay stopped sending data for 90 seconds (${this.baseUrl}). Retry in a moment.` : 'The connection to Flow Relay closed before the answer finished.')));
        },
      );
      const onAbort = () => {
        req.destroy();
        finish();
      };
      signal?.addEventListener('abort', onAbort, { once: true });
      req.on('error', () =>
        finish(
          signal?.aborted
            ? undefined
            : new Error(
                idle
                  ? `Flow Relay stopped sending data for 90 seconds (${this.baseUrl}). Retry in a moment.`
                  : unreachableMessage(this.baseUrl),
              ),
        ),
      );
      req.setTimeout(90_000, () => {
        idle = true;
        req.destroy(new Error('Request timeout'));
      });
      req.write(payload);
      req.end();
    });
  }

  async listDigests(projectId: string, limit = 10): Promise<Digest[]> {
    const res = await this.request<{ digests: Digest[] }>(
      'GET',
      `/projects/${projectId}/digests?limit=${limit}`,
    );
    return res.data.digests;
  }

  async generateInsight(
    projectId: string,
    kind: 'correlation' | 'onboarding' | 'architecture' | 'release_notes' | 'plan_review',
    body?: Record<string, unknown>,
  ): Promise<GenerateInsightResponse> {
    const res = await this.request<GenerateInsightResponse>('POST', `/projects/${projectId}/insights/${kind}`, body);
    return res.data;
  }

  async discordListChannels(): Promise<Array<{ id: string; name: string; topic: string }>> {
    const res = await this.request<{
      channels: Array<{ id: string; name: string; topic: string }>;
    }>('GET', '/discord/channels');
    return res.data.channels;
  }

  async discordSendMessage(
    channelId: string,
    payload: {
      content?: string;
      handoff_id?: string;
      insight_id?: string;
      artifact?:
        | 'last_handoff'
        | 'last_correlation'
        | 'last_onboarding'
        | 'last_architecture'
        | 'last_release_notes';
      project_id?: string;
    },
  ): Promise<{ ok: boolean; message_id: string }> {
    const res = await this.request<{ ok: boolean; message_id: string }>('POST', '/discord/send', {
      channel_id: channelId,
      ...payload,
    });
    return res.data;
  }

  async listUntrackedResources(): Promise<UntrackedResource[]> {
    const res = await this.request<UntrackedResource[]>('GET', '/integrations/untracked');
    return res.data;
  }

  async listMyWork(): Promise<MyWorkItem[]> {
    const res = await this.request<{ items: MyWorkItem[] }>('GET', '/my-work');
    return res.data.items;
  }

  async getWorkItem(projectId: string, ref: string): Promise<WorkItemRef> {
    const res = await this.request<{ item: WorkItemRef }>('GET', `/projects/${projectId}/work-items/${encodeURIComponent(ref)}`);
    return res.data.item;
  }

  async getEarnedValue(projectId: string, baseline?: number): Promise<EarnedValue> {
    const res = await this.request<EarnedValue>('GET', `/projects/${projectId}/evm${baseline === undefined ? '' : `?baseline=${baseline}`}`);
    return res.data;
  }

  async getForecast(projectId: string, mode: 'schedule' | 'throughput' = 'schedule'): Promise<ForecastResult> {
    const res = await this.request<ForecastResult>('GET', `/projects/${projectId}/forecast?mode=${mode}`);
    return res.data;
  }

  async getPortfolio(organizationId: string): Promise<PortfolioResult> {
    const res = await this.request<PortfolioResult>('GET', `/portfolio?organization_id=${encodeURIComponent(organizationId)}`);
    return res.data;
  }

  async listRaid(projectId: string): Promise<RaidEntry[]> {
    const res = await this.request<{ entries: RaidEntry[] }>('GET', `/projects/${projectId}/raid?limit=200`);
    return res.data.entries;
  }

  async createWorkItem(
    projectId: string,
    body: { title: string; description?: string; parent?: string; status?: WorkStatus },
  ): Promise<{ key: string; title: string }> {
    const res = await this.request<{ item: { key: string; title: string } }>('POST', `/projects/${projectId}/work-items`, body);
    return res.data.item;
  }

  async planWhatIf(projectId: string, question: string): Promise<WhatIfResult> {
    const res = await this.request<WhatIfResult>('POST', `/projects/${projectId}/whatif`, { question }, 70_000);
    return res.data;
  }

  async listTemplates(projectId: string): Promise<TemplateSummary[]> {
    const res = await this.request<{ templates: TemplateSummary[] }>('GET', `/projects/${projectId}/templates`);
    return res.data.templates;
  }

  async listApprovals(projectId: string): Promise<ApprovalSummary[]> {
    const res = await this.request<{ approvals: ApprovalSummary[] }>('GET', `/projects/${projectId}/approvals`);
    return res.data.approvals;
  }

  async requestChange(projectId: string, body: { item: string; title: string; note?: string; changes: Record<string, unknown> }): Promise<void> {
    await this.request('POST', `/projects/${projectId}/approvals`, body);
  }

  async listSuggestions(projectId: string): Promise<SuggestionSummary[]> {
    const res = await this.request<{ suggestions: SuggestionSummary[] }>('GET', `/projects/${projectId}/suggestions`);
    return res.data.suggestions;
  }

  async resolveSuggestion(projectId: string, suggestionId: string, action: 'accept' | 'dismiss'): Promise<string> {
    const res = await this.request<{ status?: string }>('POST', `/projects/${projectId}/suggestions/${encodeURIComponent(suggestionId)}`, { action });
    return res.data.status ?? (action === 'accept' ? 'accepted' : 'dismissed');
  }

  async createRaidEntry(projectId: string, body: RaidInput): Promise<number> {
    const res = await this.request<{ number: number }>('POST', `/projects/${projectId}/raid`, body);
    return res.data.number;
  }

  async deleteWorkItem(projectId: string, ref: string): Promise<void> {
    await this.request('DELETE', `/projects/${projectId}/work-items/${encodeURIComponent(ref)}`);
  }

  async decideApproval(projectId: string, approvalId: string, decision: 'approve' | 'reject' | 'withdraw', note?: string): Promise<string> {
    const res = await this.request<{ status: string }>('PATCH', `/projects/${projectId}/approvals/${encodeURIComponent(approvalId)}`, note ? { decision, note } : { decision });
    return res.data.status;
  }

  async applyTemplate(projectId: string, templateId: string, parent?: string): Promise<number> {
    const res = await this.request<{ created: number }>('POST', `/projects/${projectId}/templates/${encodeURIComponent(templateId)}/apply`, parent ? { parent } : {});
    return res.data.created;
  }

  async updateWorkItemStatus(
    projectId: string,
    ref: string,
    status: WorkStatus,
  ): Promise<{ key: string; title: string; status: WorkStatus }> {
    const res = await this.request<{ item: { key: string; title: string; status: WorkStatus } }>(
      'PATCH',
      `/projects/${projectId}/work-items/${encodeURIComponent(ref)}`,
      { status },
    );
    return res.data.item;
  }
}
