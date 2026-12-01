export type AIMessage = { role: "system" | "user" | "assistant"; content: string };
export type AIProvider = "cloudflare" | "ollama";

type ChatRequest = {
  messages: AIMessage[];
  maxTokens: number;
  temperature: number;
  contextTokens?: number;
  jsonSchema?: unknown;
};

export type AIResult = {
  ok: boolean;
  status: number;
  content: string;
  provider: AIProvider;
  error?: string;
};

function textContent(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (Array.isArray(value)) return value.map(textContent).filter(Boolean).join("\n").trim();
  if (!value || typeof value !== "object") return "";
  const item = value as Record<string, unknown>;
  // Cloudflare model outputs are model-specific; accept the common native and
  // OpenAI-compatible text containers without ever reading reasoning fields.
  for (const key of ["response", "generated_text", "output_text", "text", "content", "choices", "message", "delta", "result"]) {
    const text = textContent(item[key]);
    if (text) return text;
  }
  return "";
}

function describeCloudflareShape(data: Record<string, unknown>) {
  const result = data.result;
  const output = result && typeof result === "object" ? result as Record<string, unknown> : {};
  const choices = Array.isArray(output.choices) ? output.choices : Array.isArray(data.choices) ? data.choices : [];
  const first = choices[0] && typeof choices[0] === "object" ? choices[0] as Record<string, unknown> : {};
  const message = first.message && typeof first.message === "object" ? first.message as Record<string, unknown> : {};
  const contentShape = (value: unknown, depth = 0): unknown => {
    if (typeof value === "string") return { type: "string", length: value.length };
    if (value === null || typeof value !== "object") return { type: value === null ? "null" : typeof value };
    if (depth >= 3) return { type: Array.isArray(value) ? "array" : "object" };
    if (Array.isArray(value)) return { type: "array", length: value.length, items: value.slice(0, 3).map((item) => contentShape(item, depth + 1)) };
    const object = value as Record<string, unknown>;
    return { type: "object", fields: Object.fromEntries(Object.entries(object).slice(0, 12).map(([key, child]) => [key, contentShape(child, depth + 1)])) };
  };
  return {
    topKeys: Object.keys(data).slice(0, 12),
    resultType: Array.isArray(result) ? "array" : typeof result,
    resultKeys: Object.keys(output).slice(0, 12),
    choices: choices.length,
    messageKeys: Object.keys(message).slice(0, 8),
    responseType: typeof output.response,
    contentType: typeof message.content,
    contentShape: contentShape(message.content),
  };
}

export function getAIProvider(): AIProvider {
  return process.env.PATHFINDER_AI_PROVIDER === "cloudflare" ? "cloudflare" : "ollama";
}

export function getAIModel() {
  return getAIProvider() === "cloudflare"
    ? process.env.CLOUDFLARE_AI_MODEL?.trim() || "@cf/zai-org/glm-4.7-flash"
    : process.env.OLLAMA_MODEL?.trim() || "qwen2.5:3b";
}

export async function requestAIChat(input: ChatRequest, timeoutMs: number): Promise<AIResult> {
  const provider = getAIProvider();
  let response: Response;
  if (provider === "cloudflare") {
    const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
    const token = process.env.CLOUDFLARE_API_TOKEN?.trim();
    if (!accountId || !token) throw new Error("Cloudflare Workers AI needs CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN.");
    // Use the native Workers AI inference endpoint. Its `result.response` payload
    // is stable across models and avoids OpenAI-compatibility shape differences.
    response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/run/${getAIModel()}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        messages: input.messages,
        max_tokens: input.maxTokens,
        temperature: input.temperature,
        // GLM-4.7-Flash enables reasoning by default. Short answer budgets can
        // be consumed entirely by reasoning, leaving message.content null.
        chat_template_kwargs: { enable_thinking: false, clear_thinking: true },
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } else {
    const baseUrl = (process.env.OLLAMA_BASE_URL?.trim() || "http://127.0.0.1:11434").replace(/\/$/, "");
    const body: Record<string, unknown> = {
      model: getAIModel(),
      messages: input.messages,
      stream: false,
      keep_alive: "30m",
      options: { num_ctx: input.contextTokens ?? 2048, num_predict: input.maxTokens, temperature: input.temperature },
    };
    if (input.jsonSchema) body.format = input.jsonSchema;
    response = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
  }

  const raw = await response.text();
  let data: unknown;
  try { data = JSON.parse(raw); } catch { data = null; }
  const record = data && typeof data === "object" ? data as Record<string, unknown> : {};
  let content = "";
  let error: string | undefined;
  if (provider === "cloudflare") {
    const envelope = record.result && typeof record.result === "object" && !Array.isArray(record.result) ? record.result as Record<string, unknown> : record;
    const choices = Array.isArray(envelope.choices) ? envelope.choices : [];
    const first = choices[0] && typeof choices[0] === "object" ? choices[0] as Record<string, unknown> : {};
    const message = first.message && typeof first.message === "object" ? first.message as Record<string, unknown> : {};
    content = textContent(message.content) || textContent(envelope);
    const errors = Array.isArray(record.errors) ? record.errors : [];
    error = errors.map((item) => {
      if (!item || typeof item !== "object") return "";
      const message = (item as Record<string, unknown>).message;
      return typeof message === "string" ? message : "";
    }).filter(Boolean).join("; ") || undefined;
    if (response.ok && !content) {
      // This metadata helps diagnose vendor response changes without logging
      // the learner prompt, generated text, account ID, or API token.
      console.warn("[Pathfinder AI] Cloudflare returned no readable text", JSON.stringify({ model: getAIModel(), ...describeCloudflareShape(record) }));
    }
  } else {
    const message = record.message && typeof record.message === "object" ? record.message as Record<string, unknown> : {};
    content = typeof message.content === "string" ? message.content.trim() : "";
  }
  return { ok: response.ok && record.success !== false, status: response.ok && record.success === false ? 502 : response.status, content, provider, error };
}

export function providerErrorMessage(provider: AIProvider, status?: number) {
  if (!status) return provider === "cloudflare"
    ? "Pathfinder AI could not reach its AI service. Check the server settings and try again."
    : "Ollama isn't running locally. Start Ollama and make sure the configured model is installed.";
  if (status === 401 || status === 403) return provider === "cloudflare"
    ? "Cloudflare rejected the AI token or the account does not have Workers AI access. Check the token permissions and account ID."
    : "Ollama rejected the request. Check the local model configuration.";
  if (status === 404) return provider === "cloudflare"
    ? "The configured Cloudflare AI model was not found. Check CLOUDFLARE_AI_MODEL."
    : "The local AI model wasn't found. Download the configured Ollama model, then try again.";
  if (status === 429 || status === 402) return provider === "cloudflare"
    ? "The free Cloudflare AI daily allowance or request limit has been reached. Try again after the daily reset."
    : "The AI service is limiting requests. Try again shortly.";
  if (status >= 500) return "The AI service is temporarily unavailable. Please try again shortly.";
  return `The AI service rejected the request (${status}). Check the server AI settings.`;
}
