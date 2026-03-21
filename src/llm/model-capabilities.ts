export interface ModelCapabilities {
  supportsNativeFunctionCalling: boolean;
  supportsSystemPromptWithTools: boolean;
  maxContextTokens: number;
  toolCallFormat: 'native' | 'json-text' | 'none';
}

const CONSERVATIVE_DEFAULT: ModelCapabilities = {
  supportsNativeFunctionCalling: false,
  supportsSystemPromptWithTools: true,
  maxContextTokens: 4096,
  toolCallFormat: 'json-text',
};

const MODEL_CAPABILITIES: Record<string, ModelCapabilities> = {
  'Qwen3-8B-q4f16_1-MLC': {
    supportsNativeFunctionCalling: false,
    supportsSystemPromptWithTools: true,
    maxContextTokens: 32768,
    toolCallFormat: 'json-text',
  },
  'Qwen3-4B-q4f16_1-MLC': {
    supportsNativeFunctionCalling: false,
    supportsSystemPromptWithTools: true,
    maxContextTokens: 32768,
    toolCallFormat: 'json-text',
  },
  'Hermes-2-Pro-Llama-3-8B-q4f16_1-MLC': {
    supportsNativeFunctionCalling: true,
    supportsSystemPromptWithTools: false,
    maxContextTokens: 8192,
    toolCallFormat: 'json-text',
  },
  'Hermes-3-Llama-3.1-8B-q4f16_1-MLC': {
    supportsNativeFunctionCalling: true,
    supportsSystemPromptWithTools: false,
    maxContextTokens: 8192,
    toolCallFormat: 'json-text',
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

const FALLBACK_PATTERNS: Array<{ pattern: RegExp; capabilities: ModelCapabilities }> = [
  {
    pattern: /qwen/i,
    capabilities: {
      supportsNativeFunctionCalling: false,
      supportsSystemPromptWithTools: true,
      maxContextTokens: 32768,
      toolCallFormat: 'json-text',
    },
  },
  {
    pattern: /hermes/i,
    capabilities: {
      supportsNativeFunctionCalling: true,
      supportsSystemPromptWithTools: false,
      maxContextTokens: 8192,
      toolCallFormat: 'json-text',
    },
  },
];

/** Session-level failure tracking for auto-downgrade */
const failureCounts = new Map<string, number>();
const FAILURE_THRESHOLD = 3;

export function getModelCapabilities(modelId: string): ModelCapabilities {
  const exact = MODEL_CAPABILITIES[modelId];
  if (exact) {
    return maybeDowngrade(modelId, exact);
  }

  for (const { pattern, capabilities } of FALLBACK_PATTERNS) {
    if (pattern.test(modelId)) {
      return maybeDowngrade(modelId, capabilities);
    }
  }

  return CONSERVATIVE_DEFAULT;
}

export function recordToolCallingFailure(modelId: string): void {
  const count = (failureCounts.get(modelId) ?? 0) + 1;
  failureCounts.set(modelId, count);
  if (count >= FAILURE_THRESHOLD) {
    console.warn(
      `Model "${modelId}" failed native tool calling ${count} times. ` +
      `Auto-downgrading to text-based tool calling for this session.`,
    );
  }
}

function maybeDowngrade(modelId: string, caps: ModelCapabilities): ModelCapabilities {
  const count = failureCounts.get(modelId) ?? 0;
  if (count >= FAILURE_THRESHOLD && caps.toolCallFormat === 'native') {
    return { ...caps, supportsNativeFunctionCalling: false, toolCallFormat: 'json-text' };
  }
  return caps;
}
