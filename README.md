# Pi Local vLLM

Pi extension that registers a local [vLLM](https://docs.vllm.ai/) server as a model provider.

On startup it queries the server's `/v1/models` endpoint, reads each model's `id` and `max_model_len`, and registers them under the `local-vllm` provider. If the server is unreachable, the extension silently skips registering any model.

## Usage

```bash
# Default server at http://localhost:8000
pi -e ~/pi-local-vllm

# Custom server URL
VLLM_BASE_URL=http://gpu-box:8000 pi -e ~/pi-local-vllm

# Use OpenAI Responses API instead of Chat Completions
pi -e ~/pi-local-vllm --vllm-api responses
```

Then select the model with `/model` → `local-vllm/<model-id>`.

## Configuration

| Setting | Default | Description |
|---------|---------|-------------|
| `VLLM_BASE_URL` env var | `http://localhost:8000` | vLLM server base URL |
| `--vllm-api` flag | `chat_completions` | API type: `chat_completions` or `responses` |

## Reasoning and compatibility

All models are registered with `reasoning: false`, `supportsDeveloperRole: false`, and `supportsReasoningEffort: false`. Pi won't send any thinking parameters or control reasoning from its side. Handle reasoning from vLLM's side (e.g. chat template kwargs, serving flags).

## Limitations

All models are currently registered as text-only (`input: ["text"]`).
