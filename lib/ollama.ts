export type OllamaMessage = { role: "system" | "user" | "assistant"; content: string };

type OllamaChatPayload = {
  model?: string;
  messages: OllamaMessage[];
  stream?: boolean;
  [key: string]: unknown;
};

const cloudEndpoint = "https://ollama.com";

export function usesOllamaCloud() {
  return Boolean(process.env.OLLAMA_API_KEY?.trim());
}

export function getOllamaModel() {
  return usesOllamaCloud()
    ? process.env.OLLAMA_CLOUD_MODEL?.trim() || "gemma4:31b"
    : process.env.OLLAMA_MODEL?.trim() || "qwen2.5:3b";
}

export async function requestOllamaChat(payload: OllamaChatPayload, timeoutMs: number) {
  const cloud = usesOllamaCloud();
  const baseUrl = cloud
    ? cloudEndpoint
    : (process.env.OLLAMA_BASE_URL?.trim() || "http://127.0.0.1:11434").replace(/\/$/, "");
  const apiKey = process.env.OLLAMA_API_KEY?.trim();
  const requestPayload = { ...payload };
  if (cloud) delete requestPayload.keep_alive;

  return fetch(`${baseUrl}/api/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(cloud && apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
    },
    body: JSON.stringify(requestPayload),
    signal: AbortSignal.timeout(timeoutMs),
  });
}
