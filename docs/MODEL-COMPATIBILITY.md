# Model Compatibility Abstraction Layer

## Problem

The orchestrator (`src/agents/orchestrator.ts`) assumes all models behave identically: it sends tools via the `LLMChat` interface and expects structured `toolCalls` back. In reality:

- **Hermes models** support native function calling but reject system prompts when tools are present.
- **Llama 3.1 Instruct** and **Phi 3.5 Mini** do not support tool calling at all.
- Different models have different context window sizes.

Currently, `WebLLMProvider` has ad-hoc Hermes workarounds (system-prompt-to-user-message conversion, `supportsToolCalling()` gate). Non-tool-calling models simply get no tools, meaning the orchestrator's tool-based agent loop is broken for them.

The orchestrator should never know or care about model differences.

---

## Design

### 1. Model Capability Registry

A static registry maps model IDs to their capabilities. This lives in a new file `src/llm/model-capabilities.ts`.

```typescript
export interface ModelCapabilities {
  supportsNativeFunctionCalling: boolean;
  supportsSystemPromptWithTools: boolean;
  maxContextTokens: number;
  toolCallFormat: 'native' | 'hermes-xml' | 'json-text' | 'none';
}

const MODEL_CAPABILITIES: Record<string, ModelCapabilities> = {
  'Hermes-2-Pro-Llama-3-8B-q4f16_1-MLC': {
    supportsNativeFunctionCalling: true,
    supportsSystemPromptWithTools: false,
    maxContextTokens: 8192,
    toolCallFormat: 'native',
  },
  'Hermes-3-Llama-3.1-8B-q4f16_1-MLC': {
    supportsNativeFunctionCalling: true,
    supportsSystemPromptWithTools: false,
    maxContextTokens: 8192,
    toolCallFormat: 'native',
  },
  'Llama-3.1-8B-Instruct-q4f16_1-MLC': {
    supportsNativeFunctionCalling: false,
    supportsSystemPromptWithTools: true,
    maxContextTokens: 8192,
    toolCallFormat: 'json-text',
  },
  'Phi-3.5-mini-instruct-q4f16_1-MLC': {
    supportsNativeFunctionCalling: false,
    supportsSystemPromptWithTools: true,
    maxContextTokens: 4096,
    toolCallFormat: 'json-text',
  },
};

export function getModelCapabilities(modelId: string): ModelCapabilities;
```

**Fallback matcher:** If the exact ID is not found, match by prefix/regex (e.g. `/hermes/i` -> Hermes defaults). If nothing matches, return a conservative default (`supportsNativeFunctionCalling: false`, `toolCallFormat: 'json-text'`, `maxContextTokens: 4096`).

### 2. Adaptive Request Builder

A new file `src/llm/request-builder.ts` transforms an `LLMRequest` based on model capabilities before it reaches the provider.

```typescript
export function buildAdaptiveRequest(
  request: LLMRequest,
  capabilities: ModelCapabilities,
): LLMRequest;
```

**Rules:**

| Condition | Action |
|---|---|
| `toolCallFormat === 'native'` | Pass `tools` array to the provider as-is. |
| `toolCallFormat === 'json-text'` | Remove `tools` from request. Append a tool description block to the system/user prompt instructing the model to output `{"tool_call": {"name": "...", "arguments": {...}}}` when it wants to call a tool. |
| `toolCallFormat === 'none'` | Remove `tools`. No tool instructions. Agent loop effectively becomes single-turn Q&A. |
| `!supportsSystemPromptWithTools` and tools present | Move system message content into a user message prefixed with `[System Instructions]`. (This is the existing Hermes workaround, now generalized.) |
| Messages exceed `maxContextTokens` (estimated) | Truncate oldest non-system messages. Keep system prompt + last N messages that fit. Log a warning. |

**Token estimation:** Use a simple heuristic (chars / 4) rather than a tokenizer dependency. This is good enough for truncation decisions.

**Text-based tool prompt template** (appended to system prompt or injected as user message):

```
You have access to these tools:

{{#each tools}}
- {{name}}: {{description}}
  Parameters: {{json parameters}}
{{/each}}

To call a tool, respond with EXACTLY this JSON format on its own line:
{"tool_call": {"name": "<tool_name>", "arguments": {<parameters>}}}

You may call multiple tools by outputting multiple JSON objects, one per line.
After all tool calls, wait for results before continuing.
If you do not need a tool, respond normally with text.
```

### 3. Adaptive Response Parser

A new file `src/llm/response-parser.ts` normalizes LLM output into the standard `LLMToolCall[]` format.

```typescript
export function parseToolCalls(
  content: string,
  capabilities: ModelCapabilities,
): { cleanedContent: string; toolCalls: LLMToolCall[] };
```

**Strategy by `toolCallFormat`:**

| Format | Parsing |
|---|---|
| `native` | No parsing needed. Tool calls come structured from the provider. Pass through. |
| `json-text` | Scan response text for lines matching `{"tool_call": ...}`. Parse each as JSON. Extract `name` and `arguments`. Strip matched lines from content. Return remaining text as `cleanedContent`. |
| `hermes-xml` | (Future) Parse `<tool_call>...</tool_call>` XML blocks that some Hermes models emit in edge cases. |
| `none` | Return content as-is, no tool calls. |

**JSON-text parsing details:**
1. Split response by newlines.
2. For each line, attempt `JSON.parse()`. If it has a `tool_call` key with `name` and `arguments`, treat it as a tool call.
3. Also handle the case where the model wraps tool calls in markdown code blocks (` ```json ... ``` `).
4. Generate synthetic `id` values (`call_0`, `call_1`, ...) since text-based responses have no IDs.

### 4. Integration Point: CompatibilityLayer

A new file `src/llm/compatibility-layer.ts` wraps `LLMProvider` and exposes the same `LLMProvider` interface, making it a transparent decorator.

```typescript
export class CompatibilityLayer implements LLMProvider {
  constructor(
    private inner: LLMProvider,
    private getCapabilities: (modelId: string) => ModelCapabilities,
  ) {}

  async *generate(request: LLMRequest): AsyncGenerator<LLMStreamChunk> {
    const modelId = this.getLoadedModel()!;
    const caps = this.getCapabilities(modelId);

    // 1. Adapt request
    const adapted = buildAdaptiveRequest(request, caps);

    // 2. Forward to inner provider
    // 3. If native tool calling, yield chunks as-is
    // 4. If text-based, accumulate content, parse tool calls at finish, yield normalized chunks
  }

  // Delegate load/unload/isLoaded/getLoadedModel to inner
}
```

**How it slots in:**

```
Before:  Orchestrator -> LLMChatAdapter -> WebLLMProvider
After:   Orchestrator -> LLMChatAdapter -> CompatibilityLayer -> WebLLMProvider
```

The `LLMChatAdapter` and `Orchestrator` require zero changes. The compatibility layer is injected at construction time.

### 5. Error Recovery

Inside `CompatibilityLayer.generate()`:

```typescript
try {
  // Try with adapted request (may include native tools)
  yield* this.inner.generate(adapted);
} catch (error) {
  if (caps.toolCallFormat === 'native' && hasTools(request)) {
    console.warn(`Native tool calling failed for ${modelId}, retrying with text-based fallback`);
    // Downgrade to json-text format for this request
    const fallbackCaps = { ...caps, toolCallFormat: 'json-text' as const };
    const fallbackRequest = buildAdaptiveRequest(request, fallbackCaps);
    yield* this.inner.generate(fallbackRequest);
    // Record the failure for future requests
    recordToolCallingFailure(modelId);
  } else {
    throw error;
  }
}
```

**Failure tracking:** A simple in-memory map counts failures per model. After N failures (e.g. 3), `getModelCapabilities()` automatically downgrades that model's `toolCallFormat` to `'json-text'` for the rest of the session. This is not persisted -- a page reload resets it.

### 6. Changes to Existing Files

| File | Change |
|---|---|
| `src/llm/web-llm-provider.ts` | **Remove** `isHermesModel()`, `supportsToolCalling()`, and the system-prompt workaround. The provider becomes a thin pass-through to web-llm. Always forward tools if present; always forward system prompts. The compatibility layer handles adaptation. |
| `src/llm/engine.ts` | **Add** `ModelCapabilities` to exports. **Update** `RECOMMENDED_MODELS` to include a `capabilities` field per model. |
| Wherever `WebLLMProvider` is constructed | Wrap it: `new CompatibilityLayer(new WebLLMProvider(), getModelCapabilities)`. |
| `src/llm/llm-chat-adapter.ts` | No changes. |
| `src/agents/orchestrator.ts` | No changes. |

### 7. New Files

| File | Purpose |
|---|---|
| `src/llm/model-capabilities.ts` | `ModelCapabilities` type, registry, `getModelCapabilities()` |
| `src/llm/request-builder.ts` | `buildAdaptiveRequest()` |
| `src/llm/response-parser.ts` | `parseToolCalls()` |
| `src/llm/compatibility-layer.ts` | `CompatibilityLayer` class |

### 8. Testing Strategy

- **Unit tests for `request-builder`:** Verify system prompt moves to user message when `!supportsSystemPromptWithTools`. Verify tools converted to text description when `toolCallFormat === 'json-text'`. Verify context truncation.
- **Unit tests for `response-parser`:** Verify JSON-text extraction from various model output formats (clean JSON, markdown-wrapped, mixed with text). Verify native pass-through.
- **Unit tests for `compatibility-layer`:** Mock `LLMProvider`, verify end-to-end request/response transformation. Verify error recovery fallback triggers.
- **Integration test:** Load a non-tool-calling model, send a tool-bearing request, verify the orchestrator receives valid tool calls parsed from text.

---

## Non-Goals

- **Tokenizer integration** -- char/4 heuristic is sufficient for now.
- **Persistent capability learning** -- session-only failure tracking. No localStorage.
- **Supporting non-web-llm providers** -- the `LLMProvider` interface already abstracts this; a future OpenAI/Anthropic provider would just implement `LLMProvider` directly with its own native capabilities.
- **Automatic model selection** -- the user still picks the model. We just make any model work.
