import { useCallback, useRef } from 'react';
import { useAppStore } from '@/store/app-store';
import { getSharedProvider } from '@/llm/provider-singleton';
import posthog from 'posthog-js';
import type { LLMRequest, LLMStreamChunk } from '@/llm/engine';
import { clearSpecificModelCache, checkStorageForDownload } from '@/utils/storage-cleanup';

function getProvider() {
  return getSharedProvider();
}

export function useLLM() {
  const setLLMStatus = useAppStore((s) => s.setLLMStatus);
  const setLLMProgress = useAppStore((s) => s.setLLMProgress);
  const setLLMModelName = useAppStore((s) => s.setLLMModelName);
  const setLLMError = useAppStore((s) => s.setLLMError);
  const llmStatus = useAppStore((s) => s.llmStatus);
  const llmModelName = useAppStore((s) => s.llmModelName);
  const abortRef = useRef<AbortController | null>(null);

  const loadModel = useCallback(async (modelId: string) => {
    const provider = getProvider();

    if (provider.getLoadedModel() === modelId) {
      setLLMStatus('ready');
      return;
    }

    const previousModelId = provider.getLoadedModel();

    try {
      setLLMStatus('loading');
      setLLMProgress(0);
      setLLMError(null);

      // Check storage before downloading — assume ~4GB for most models
      const estimatedBytes = 4 * 1024 * 1024 * 1024;
      const storageCheck = await checkStorageForDownload(estimatedBytes);
      if (!storageCheck.hasSpace && previousModelId && previousModelId !== modelId) {
        // Auto-clear the previous model to free space
        console.log(`[swarm] Low storage: clearing previous model cache (${previousModelId})`);
        await clearSpecificModelCache(previousModelId);
      }

      await provider.load(modelId, (progress, _text) => {
        setLLMProgress(progress);
      });

      setLLMModelName(modelId);
      setLLMStatus('ready');
      posthog.capture('model_loaded', { model_id: modelId });
      localStorage.setItem('swarm-last-model', modelId);

      // After successful load, clean up previous model cache if it was a switch
      if (previousModelId && previousModelId !== modelId) {
        clearSpecificModelCache(previousModelId).catch((err) =>
          console.warn('[swarm] Failed to clear previous model cache:', err),
        );
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setLLMError(message);
      setLLMStatus('error');
    }
  }, [setLLMStatus, setLLMProgress, setLLMModelName, setLLMError]);

  const generate = useCallback(async function* (
    request: LLMRequest
  ): AsyncGenerator<LLMStreamChunk> {
    const provider = getProvider();
    if (!provider.isLoaded()) {
      throw new Error('Model not loaded. Call loadModel() first.');
    }

    setLLMStatus('generating');
    abortRef.current = new AbortController();

    try {
      for await (const chunk of provider.generate(request)) {
        if (abortRef.current?.signal.aborted) break;
        yield chunk;
      }
    } finally {
      setLLMStatus('ready');
      abortRef.current = null;
    }
  }, [setLLMStatus]);

  const abort = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const unload = useCallback(async () => {
    const provider = getProvider();
    await provider.unload();
    setLLMModelName(null);
    setLLMStatus('idle');
  }, [setLLMModelName, setLLMStatus]);

  return {
    loadModel,
    generate,
    abort,
    unload,
    isLoaded: llmStatus === 'ready' || llmStatus === 'generating',
    isGenerating: llmStatus === 'generating',
    modelName: llmModelName,
    status: llmStatus,
  };
}
