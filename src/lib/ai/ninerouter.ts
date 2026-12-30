export type ModelTier = 'fast' | 'reasoning' | 'vision';

export type ChatContentPart =
  | { type: 'text'; text: string }
  | { type: 'image_url'; image_url: { url: string } };

export interface NineRouterMessage {
  role: 'system' | 'user' | 'assistant';
  content: string | ChatContentPart[];
}

function resolveModel(tier: ModelTier): string {
  if (tier === 'reasoning') {
    return process.env.NINEROUTER_MODEL_REASONING || 'gemini-2.5-pro';
  }
  if (tier === 'vision') {
    return (
      process.env.NINEROUTER_MODEL_VISION ||
      'nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b'
    );
  }
  return process.env.NINEROUTER_MODEL_FAST || 'gemini-2.5-flash';
}

function resolveDefaultMaxTokens(tier: ModelTier): number {
  if (tier === 'reasoning') return 4096;
  return 4096;
}

export function stripModelThinkingArtifacts(raw: string): string {
  let cleaned = raw
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/<think>[\s\S]*$/gi, '')
    .trim();

  // Strip leaked English chain-of-thought preambles if a provider emits them into content.
  if (
    /^(?:here['’]?s a thinking process|thinking process)\s*:/i.test(cleaned)
  ) {
    const draftMatch = cleaned.match(
      /(?:draft(?:\s+response)?|final\s+answer|final\s+response|output)\s*:\s*["']?([\s\S]+?)["']?$/i
    );
    if (draftMatch?.[1]) {
      cleaned = draftMatch[1].trim();
    } else {
      return '';
    }
  }

  return cleaned.trim();
}

function resolveDefaultTimeoutMs(tier: ModelTier): number {
  if (tier === 'reasoning') return 45_000;
  return 30_000;
}

export function getNineRouterBaseUrl(): string {
  const raw = process.env.NINEROUTER_BASE_URL || 'http://127.0.0.1:20128/v1';
  return raw.replace(/\/+$/, '');
}

export function getNineRouterAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};
  const key = process.env.NINEROUTER_API_KEY?.trim();
  if (key) {
    headers.Authorization = `Bearer ${key}`;
  }
  return headers;
}

function buildAuthHeaders(): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    ...getNineRouterAuthHeaders(),
  };
}

export async function callNineRouter(params: {
  modelTier: ModelTier;
  messages: NineRouterMessage[];
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
  modelOverride?: string;
}): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    params.timeoutMs ?? resolveDefaultTimeoutMs(params.modelTier)
  );

  try {
    const response = await fetch(`${getNineRouterBaseUrl()}/chat/completions`, {
      method: 'POST',
      headers: buildAuthHeaders(),
      body: JSON.stringify({
        model: params.modelOverride || resolveModel(params.modelTier),
        messages: params.messages,
        temperature: params.temperature ?? 0.5,
        max_tokens: params.maxTokens ?? resolveDefaultMaxTokens(params.modelTier),
        stream: true,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(
        `9Router HTTP ${response.status}: ${errText.slice(0, 200)}`
      );
    }

    const contentType = response.headers.get('content-type') || '';
    let content = '';

    if (contentType.includes('text/event-stream')) {
      const rawStream = await response.text();
      for (const line of rawStream.split('\n')) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const payload = trimmed.slice(5).trim();
        if (!payload || payload === '[DONE]') continue;
        try {
          const chunk = JSON.parse(payload) as {
            choices?: Array<{
              delta?: { content?: string | null };
              message?: { content?: string | null };
            }>;
          };
          const piece =
            chunk.choices?.[0]?.delta?.content ??
            chunk.choices?.[0]?.message?.content;
          if (piece) content += piece;
        } catch {
          // Ignore malformed keep-alive SSE frames.
        }
      }
      content = stripModelThinkingArtifacts(content);
    } else {
      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string | null } }>;
      };
      content = stripModelThinkingArtifacts(
        data.choices?.[0]?.message?.content ?? ''
      );
    }

    if (!content) {
      throw new Error('9Router mengembalikan respons kosong atau hanya thinking log.');
    }
    return content;
  } finally {
    clearTimeout(timeout);
  }
}

export async function listNineRouterModels(timeoutMs = 8_000): Promise<{
  ok: boolean;
  baseUrl: string;
  models: string[];
  error?: string;
}> {
  const baseUrl = getNineRouterBaseUrl();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${baseUrl}/models`, {
      method: 'GET',
      headers: buildAuthHeaders(),
      signal: controller.signal,
    });
    if (!res.ok) {
      return {
        ok: false,
        baseUrl,
        models: [],
        error: `HTTP ${res.status}`,
      };
    }
    const json = (await res.json()) as { data?: Array<{ id?: string }> };
    const models = (json.data ?? [])
      .map((item) => item.id)
      .filter((id): id is string => Boolean(id));
    return { ok: true, baseUrl, models };
  } catch (err) {
    return {
      ok: false,
      baseUrl,
      models: [],
      error: err instanceof Error ? err.message : 'Gagal menghubungi 9Router',
    };
  } finally {
    clearTimeout(timeout);
  }
}
