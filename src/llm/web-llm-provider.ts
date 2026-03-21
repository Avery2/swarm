import * as webllm from '@mlc-ai/web-llm';
import type { LLMProvider, LLMRequest, LLMStreamChunk, LLMToolCall } from './engine';

/** Hermes models support function calling but reject custom system prompts when tools are present. */
function isHermesModel(modelId: string): boolean {
  return /hermes/i.test(modelId);
}

/** Only Hermes models currently support web-llm's native tool calling. */
function supportsToolCalling(modelId: string): boolean {
  return isHermesModel(modelId);
}

export class WebLLMProvider implements LLMProvider {
  private engine: webllm.MLCEngineInterface | null = null;
  private loadedModelId: string | null = null;

  async load(
    modelId: string,
    onProgress?: (progress: number, text: string) => void,
  ): Promise<void> {
    if (this.loadedModelId === modelId && this.engine) {
      return;
    }

    if (this.engine) {
      await this.unload();
    }

    const initProgressCallback = (report: webllm.InitProgressReport) => {
      onProgress?.(report.progress, report.text);
    };

    this.engine = await webllm.CreateMLCEngine(modelId, {
      initProgressCallback,
    });
    this.loadedModelId = modelId;
  }

  async *generate(request: LLMRequest): AsyncGenerator<LLMStreamChunk> {
    if (!this.engine) {
      throw new Error('LLM engine not loaded. Call load() first.');
    }

    const modelId = this.loadedModelId ?? '';
    const hasTools = !!(request.tools && request.tools.length > 0);
    const modelSupportsTools = supportsToolCalling(modelId);

    // Build messages, handling Hermes system-prompt restriction
    let mappedMessages = request.messages.map((msg) => {
      if (msg.role === 'tool') {
        return {
          role: msg.role as 'tool',
          content: msg.content,
          tool_call_id: msg.tool_call_id ?? '',
        };
      }
      return {
        role: msg.role as 'user' | 'assistant' | 'system',
        content: msg.content,
      };
    });

    // Hermes models reject custom system prompts when tools are specified.
    // Move system message content into a user message prefix instead.
    if (hasTools && modelSupportsTools) {
      const systemMsg = mappedMessages.find((m) => m.role === 'system');
      if (systemMsg) {
        const systemContent = systemMsg.content;
        mappedMessages = mappedMessages.filter((m) => m.role !== 'system');
        // Prepend as a user message with clear framing
        mappedMessages.unshift({
          role: 'user' as const,
          content: `[System Instructions]\n${systemContent}`,
        });
      }
    }

    const completionRequest: webllm.ChatCompletionRequest = {
      messages: mappedMessages,
      stream: true,
      stream_options: { include_usage: true },
      temperature: request.temperature,
      max_tokens: request.maxTokens,
      stop: request.stopSequences,
    };

    // Only send tools if the model actually supports native tool calling
    if (hasTools && modelSupportsTools) {
      completionRequest.tools = request.tools as webllm.ChatCompletionTool[];
      completionRequest.tool_choice = 'auto';
    }

    const chunks = await this.engine.chat.completions.create(completionRequest);

    const accumulatedToolCalls = new Map<
      number,
      { id: string; functionName: string; arguments: string }
    >();

    for await (const chunk of chunks) {
      const choice = chunk.choices[0];
      if (!choice) continue;

      const delta = choice.delta;
      const streamChunk: LLMStreamChunk = {
        finishReason: choice.finish_reason,
      };

      if (delta.content) {
        streamChunk.content = delta.content;
      }

      if (delta.tool_calls) {
        for (const tc of delta.tool_calls) {
          const idx = tc.index ?? 0;
          const existing = accumulatedToolCalls.get(idx);
          if (existing) {
            existing.arguments += tc.function?.arguments ?? '';
          } else {
            accumulatedToolCalls.set(idx, {
              id: tc.id ?? `call_${idx}`,
              functionName: tc.function?.name ?? '',
              arguments: tc.function?.arguments ?? '',
            });
          }
        }
      }

      if (choice.finish_reason === 'tool_calls' || choice.finish_reason === 'stop') {
        if (accumulatedToolCalls.size > 0) {
          const toolCalls: LLMToolCall[] = [];
          for (const [, tc] of accumulatedToolCalls) {
            toolCalls.push({
              id: tc.id,
              function: {
                name: tc.functionName,
                arguments: tc.arguments,
              },
            });
          }
          streamChunk.toolCalls = toolCalls;
          accumulatedToolCalls.clear();
        }
      }

      yield streamChunk;
    }
  }

  isLoaded(): boolean {
    return this.engine !== null && this.loadedModelId !== null;
  }

  async unload(): Promise<void> {
    if (this.engine) {
      await this.engine.unload();
      this.engine = null;
      this.loadedModelId = null;
    }
  }

  getLoadedModel(): string | null {
    return this.loadedModelId;
  }
}
