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

const PI_API_BY_VLLM_TYPE: Record<string, "openai-completions" | "openai-responses"> = {
  chat_completions: "openai-completions",
  responses: "openai-responses",
};

export default async function (pi: ExtensionAPI) {
  pi.registerFlag("vllm-api", {
    description: "vLLM API type: chat_completions (default) or responses",
    type: "string",
    default: "chat_completions",
  });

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

  const apiFlag = pi.getFlag("vllm-api") as string;
  const api = PI_API_BY_VLLM_TYPE[apiFlag];
  if (api === undefined) {
    throw new Error(
      `[pi-local-vllm] Invalid --vllm-api value "${apiFlag}". Allowed: ${Object.keys(PI_API_BY_VLLM_TYPE).join(", ")}`,
    );
  }

  pi.registerProvider("local-vllm", {
    name: "Local vLLM",
    baseUrl: `${baseUrl}/v1`,
    apiKey: "none",
    api,
    models: payload.data.map((m) => {
      if (m.max_model_len == null) {
        console.warn(`[pi-local-vllm] Model "${m.id}" did not report max_model_len. Using default value of 16384`);
        m.max_model_len = 16384;
      }
      return {
        id: m.id,
        name: m.id,
        reasoning: false,
        input: ["text"],
        cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
        contextWindow: m.max_model_len,
        maxTokens: m.max_model_len,
        compat: {
          supportsDeveloperRole: false,
          supportsReasoningEffort: false,
        },
      };
    }),
  });
}
