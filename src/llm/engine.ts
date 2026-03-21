import type { LLMFunctionDef } from '@/types/tool';

export interface LLMRequest {
  messages: Array<{ role: string; content: string; tool_call_id?: string }>;
  tools?: LLMFunctionDef[];
  temperature?: number;
  maxTokens?: number;
  stopSequences?: string[];
}

export interface LLMToolCall {
  id: string;
  function: {
    name: string;
    arguments: string;
  };
}

export interface LLMStreamChunk {
  content?: string;
  toolCalls?: LLMToolCall[];
  finishReason?: string | null;
}

export interface LLMProvider {
  load(modelId: string, onProgress?: (progress: number, text: string) => void): Promise<void>;
  generate(request: LLMRequest): AsyncGenerator<LLMStreamChunk>;
  isLoaded(): boolean;
  unload(): Promise<void>;
  getLoadedModel(): string | null;
}

export const RECOMMENDED_MODELS = [
  {
    id: 'Hermes-2-Pro-Llama-3-8B-q4f16_1-MLC',
    name: 'Hermes 2 Pro Llama 3 8B',
    size: '~4GB',
    description: 'Best for agents. Optimized for function calling and tool use.',
  },
  {
    id: 'Hermes-3-Llama-3.1-8B-q4f16_1-MLC',
    name: 'Hermes 3 Llama 3.1 8B',
    size: '~4GB',
    description: 'Latest Hermes. Strong function calling and instruction following.',
  },
  {
    id: 'Llama-3.1-8B-Instruct-q4f16_1-MLC',
    name: 'Llama 3.1 8B Instruct',
    size: '~4GB',
    description: 'General purpose. Does not support tool calling.',
  },
  {
    id: 'Phi-3.5-mini-instruct-q4f16_1-MLC',
    name: 'Phi 3.5 Mini Instruct',
    size: '~2GB',
    description: 'Smallest/fastest. Does not support tool calling.',
  },
] as const;

export type RecommendedModelId = (typeof RECOMMENDED_MODELS)[number]['id'];

export async function checkWebGPUSupport(): Promise<{ supported: boolean; error?: string }> {
  if (!navigator.gpu) {
    return {
      supported: false,
      error: 'WebGPU is not supported in this browser. Please use Chrome 113+, Edge 113+, or another WebGPU-enabled browser.',
    };
  }
  try {
    const adapter = await navigator.gpu.requestAdapter();
    if (!adapter) {
      return {
        supported: false,
        error: 'No WebGPU adapter found. Your GPU may not be supported.',
      };
    }
    return { supported: true };
  } catch {
    return {
      supported: false,
      error: 'Failed to initialize WebGPU. Please ensure your GPU drivers are up to date.',
    };
  }
}
