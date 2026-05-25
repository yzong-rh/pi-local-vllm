/**
 * Local vLLM Provider Extension
 *
 * Registers a local vLLM server as a Pi provider by querying its
 * OpenAI-compatible v1/models endpoint for the served model.
 *
 * Set VLLM_BASE_URL to the server's base URL (default: http://localhost:8000).
 */

import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

interface VLLMModel {
  id: string;
  max_model_len?: number;
}

export default async function (pi: ExtensionAPI) {
  const baseUrl = (process.env.VLLM_BASE_URL ?? "http://localhost:8000").replace(/\/+$/, "");

  let payload: { data: VLLMModel[] };
  try {
    const response = await fetch(`${baseUrl}/v1/models`, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) {
      return;
    }
    payload = (await response.json()) as { data: VLLMModel[] };
  } catch (err) {
    return;
  }

  if (payload.data.length === 0) {
    return;
  }

  const models = payload.data.map((m) => {
    if (m.max_model_len == null) {
      console.warn(`[pi-local-vllm] Model "${m.id}" did not report max_model_len. Using default value of 16384`);
      m.max_model_len = 16384;
    }
    return {
      id: m.id,
      name: m.id,
      reasoning: false,
      input: ["text"] as ("text" | "image")[],
      cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
      contextWindow: m.max_model_len,
      maxTokens: m.max_model_len,
      compat: {
        supportsDeveloperRole: false,
        supportsReasoningEffort: false,
      },
    };
  });

  const shared = { baseUrl: `${baseUrl}/v1`, apiKey: "none", models };

  pi.registerProvider("local-vllm-cc", {
    name: "Local vLLM (Chat Completions)",
    api: "openai-completions",
    ...shared,
  });

  pi.registerProvider("local-vllm-resp", {
    name: "Local vLLM (Responses)",
    api: "openai-responses",
    ...shared,
  });
}
