/**
 * A minimal OpenRouter chat-completions client with strict structured output: the response is
 * parsed and checked against the same Zod schema that produced the request's JSON Schema.
 */
import { z } from 'zod';

export const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

export type Part =
  | { type: 'text'; text: string }
  | { type: 'image_url'; image_url: { url: string } };

export interface Usage {
  promptTokens: number;
  completionTokens: number;
  reasoningTokens: number;
  cost: number;
}

export const noUsage = (): Usage => ({
  promptTokens: 0,
  completionTokens: 0,
  reasoningTokens: 0,
  cost: 0,
});

export function addUsage(a: Usage, b: Usage): Usage {
  return {
    promptTokens: a.promptTokens + b.promptTokens,
    completionTokens: a.completionTokens + b.completionTokens,
    reasoningTokens: a.reasoningTokens + b.reasoningTokens,
    cost: a.cost + b.cost,
  };
}

export interface ChatRequest<T> {
  apiKey: string;
  model: string;
  /** Names the JSON Schema in the request. */
  name: string;
  schema: z.ZodType<T>;
  system: string;
  content: Part[];
  seed?: number;
  reasoning?: 'low' | 'medium' | 'high';
  maxTokens?: number;
  /** Injected in tests. */
  fetch?: typeof fetch;
  /** Waits before a retry; injected in tests. */
  sleep?: (ms: number) => Promise<void>;
}

export interface ChatResult<T> {
  data: T;
  usage: Usage;
  provider: string | null;
}

export class OpenRouterError extends Error {
  readonly status: number | null;
  constructor(message: string, status: number | null = null) {
    super(message);
    this.status = status;
  }
}

export const pngPart = (png: Buffer): Part => ({
  type: 'image_url',
  image_url: { url: `data:image/png;base64,${png.toString('base64')}` },
});

/** Strict JSON Schema for a Zod object: every property required, no extra properties. */
export function strictSchema(schema: z.ZodType): Record<string, unknown> {
  const { $schema: _drop, ...rest } = z.toJSONSchema(schema, { target: 'draft-7' }) as Record<
    string,
    unknown
  >;
  return rest;
}

const RETRY_STATUS = new Set([408, 429, 500, 502, 503, 504]);
/** Rate limits (429) are waited out longer than other transient failures. */
const MAX_RETRIES = { rateLimit: 8, other: 3 };
const realSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/**
 * How long to wait before retrying: until the reset time OpenRouter reports for a rate limit
 * (the Retry-After header, or X-RateLimit-Reset in the error's metadata), else exponential
 * back-off. Capped at 70 seconds.
 */
export function retryDelay(attempt: number, res: Response | null, body: string, now = Date.now()) {
  const fallback = Math.min(70_000, 5_000 * 2 ** attempt);
  const after = Number(res?.headers.get('retry-after'));
  if (after > 0) return Math.min(70_000, after * 1000 + 500);
  try {
    const meta = (
      JSON.parse(body) as { error?: { metadata?: { headers?: Record<string, string> } } }
    ).error?.metadata?.headers;
    const reset = Number(meta?.['X-RateLimit-Reset']);
    if (reset > now) return Math.min(70_000, reset - now + 500);
  } catch {}
  return fallback;
}

function readUsage(u: Record<string, unknown> | undefined): Usage {
  const n = (v: unknown) => (typeof v === 'number' ? v : 0);
  const details = (u?.completion_tokens_details ?? {}) as Record<string, unknown>;
  return {
    promptTokens: n(u?.prompt_tokens),
    completionTokens: n(u?.completion_tokens),
    reasoningTokens: n(details.reasoning_tokens),
    cost: n(u?.cost),
  };
}

/**
 * Sends one request and returns the checked data. Retries a transient failure (waiting out a
 * rate limit), and an unparseable or invalid answer once, telling the model what was wrong.
 * Usage is summed over every attempt.
 */
export async function chat<T>(req: ChatRequest<T>): Promise<ChatResult<T>> {
  const doFetch = req.fetch ?? fetch;
  const sleep = req.sleep ?? realSleep;
  const messages: { role: string; content: string | Part[] }[] = [
    { role: 'system', content: req.system },
    { role: 'user', content: req.content },
  ];
  let usage = noUsage();
  let fixes = 0;
  for (let attempt = 0; ; attempt++) {
    const res = await doFetch(OPENROUTER_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${req.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: req.model,
        messages,
        temperature: 0,
        ...(req.seed !== undefined ? { seed: req.seed } : {}),
        ...(req.reasoning ? { reasoning: { effort: req.reasoning } } : {}),
        max_tokens: req.maxTokens ?? 16000,
        response_format: {
          type: 'json_schema',
          json_schema: { name: req.name, strict: true, schema: strictSchema(req.schema) },
        },
        provider: { require_parameters: true },
        usage: { include: true },
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      const max = res.status === 429 ? MAX_RETRIES.rateLimit : MAX_RETRIES.other;
      if (RETRY_STATUS.has(res.status) && attempt < max) {
        await sleep(retryDelay(attempt, res, body));
        continue;
      }
      throw new OpenRouterError(`OpenRouter ${res.status}: ${body.slice(0, 500)}`, res.status);
    }
    const json = (await res.json()) as {
      choices?: { message?: { content?: string }; finish_reason?: string }[];
      usage?: Record<string, unknown>;
      provider?: string;
      error?: { message?: string; code?: number };
    };
    if (json.error) {
      const code = json.error.code ?? null;
      const max = code === 429 ? MAX_RETRIES.rateLimit : MAX_RETRIES.other;
      if (code !== null && RETRY_STATUS.has(code) && attempt < max) {
        await sleep(retryDelay(attempt, null, JSON.stringify(json)));
        continue;
      }
      throw new OpenRouterError(`OpenRouter error: ${json.error.message ?? 'unknown'}`, code);
    }
    usage = addUsage(usage, readUsage(json.usage));
    const choice = json.choices?.[0];
    const content = choice?.message?.content ?? '';
    let problem: string;
    try {
      const parsed = req.schema.safeParse(JSON.parse(content));
      if (parsed.success) return { data: parsed.data, usage, provider: json.provider ?? null };
      problem = z.prettifyError(parsed.error);
    } catch (e) {
      problem = `not JSON (${(e as Error).message}); finish_reason ${choice?.finish_reason ?? '?'}`;
    }
    if (fixes++ >= 1)
      throw new OpenRouterError(`${req.name}: the answer did not fit the schema: ${problem}`);
    messages.push(
      { role: 'assistant', content },
      {
        role: 'user',
        content: [
          {
            type: 'text',
            text: `That answer did not fit the schema:\n${problem}\nAnswer again, the whole answer, fitting the schema.`,
          },
        ],
      },
    );
  }
}
