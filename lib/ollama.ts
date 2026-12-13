export type OllamaConfig = {
  host: string;
  model: string;
  timeoutMs: number;
};

export function ollamaConfig(overrides: Partial<OllamaConfig> = {}): OllamaConfig {
  const host = (
    overrides.host ??
    process.env.OLLAMA_HOST ??
    "http://127.0.0.1:11434"
  ).replace(/\/$/, "");
  return {
    host,
    model: overrides.model ?? process.env.OLLAMA_MODEL ?? "qwen2.5",
    timeoutMs: overrides.timeoutMs ?? Number(process.env.OLLAMA_TIMEOUT_MS ?? 120_000),
  };
}

export type OllamaStatus =
  | { ok: true; host: string; model: string; models: string[] }
  | { ok: false; host: string; model: string; error: string };

export async function checkOllama(
  overrides: Partial<OllamaConfig> = {},
): Promise<OllamaStatus> {
  const config = ollamaConfig(overrides);
  try {
    const response = await fetch(`${config.host}/api/tags`, {
      signal: AbortSignal.timeout(4_000),
    });
    if (!response.ok) {
      return {
        ok: false,
        host: config.host,
        model: config.model,
        error: `Ollama responded ${response.status}.`,
      };
    }
    const body = (await response.json()) as {
      models?: { name?: string }[];
    };
    const models = (body.models ?? [])
      .map((item) => item.name ?? "")
      .filter(Boolean);
    const hasModel = models.some(
      (name) => name === config.model || name.startsWith(`${config.model}:`),
    );
    if (!hasModel) {
      return {
        ok: false,
        host: config.host,
        model: config.model,
        error: `Model "${config.model}" is not pulled. Run: ollama pull ${config.model}`,
      };
    }
    return { ok: true, host: config.host, model: config.model, models };
  } catch (cause) {
    return {
      ok: false,
      host: config.host,
      model: config.model,
      error:
        cause instanceof Error
          ? `Cannot reach Ollama at ${config.host} (${cause.message}). Start it with: ollama serve`
          : `Cannot reach Ollama at ${config.host}.`,
    };
  }
}

export async function ollamaChat(
  messages: { role: "system" | "user" | "assistant"; content: string }[],
  overrides: Partial<OllamaConfig> = {},
): Promise<string> {
  const config = ollamaConfig(overrides);
  const response = await fetch(`${config.host}/api/chat`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    signal: AbortSignal.timeout(config.timeoutMs),
    body: JSON.stringify({
      model: config.model,
      stream: false,
      format: "json",
      options: {
        temperature: 0.1,
      },
      messages,
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `Ollama chat failed (${response.status})${detail ? `: ${detail.slice(0, 240)}` : ""}`,
    );
  }

  const body = (await response.json()) as {
    message?: { content?: string };
    error?: string;
  };
  if (body.error) throw new Error(body.error);
  const content = body.message?.content?.trim();
  if (!content) throw new Error("Ollama returned an empty message.");
  return content;
}
