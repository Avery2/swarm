import { useCallback, useRef } from 'react';
import { useAppStore } from '@/store/app-store';
import { WebLLMProvider } from '@/llm/web-llm-provider';
import { checkWebGPUSupport, type LLMRequest, type LLMStreamChunk } from '@/llm/engine';

const provider = new WebLLMProvider();

export function useLLM() {
  const setLLMStatus = useAppStore((s) => s.setLLMStatus);
  const setLLMProgress = useAppStore((s) => s.setLLMProgress);
  const setLLMModelName = useAppStore((s) => s.setLLMModelName);
  const setLLMError = useAppStore((s) => s.setLLMError);
  const abortRef = useRef(false);

  const loadModel = useCallback(
    async (modelId: string) => {
      const gpuCheck = await checkWebGPUSupport();
      if (!gpuCheck.supported) {
        setLLMStatus('error');
        setLLMError(gpuCheck.error ?? 'WebGPU not supported');
        return;
      }

      setLLMStatus('loading');
      setLLMProgress(0);
      setLLMError(null);

      try {
        await provider.load(modelId, (progress, text) => {
          setLLMProgress(progress);
          setLLMModelName(text);
        });
        setLLMStatus('ready');
        setLLMModelName(modelId);
        localStorage.setItem('swarm-last-model', modelId);
      } catch (err) {
        setLLMStatus('error');
        setLLMError(err instanceof Error ? err.message : String(err));
      }
    },
    [setLLMStatus, setLLMProgress, setLLMModelName, setLLMError],
  );

  const generate = useCallback(
    async function* (request: LLMRequest): AsyncGenerator<LLMStreamChunk> {
      if (!provider.isLoaded()) {
        throw new Error('Model not loaded');
      }

      abortRef.current = false;
      setLLMStatus('generating');

      try {
        for await (const chunk of provider.generate(request)) {
          if (abortRef.current) break;
          yield chunk;
        }
      } finally {
        if (provider.isLoaded()) {
          setLLMStatus('ready');
        }
      }
    },
    [setLLMStatus],
  );

  const abort = useCallback(() => {
    abortRef.current = true;
  }, []);

  const unload = useCallback(async () => {
    await provider.unload();
    setLLMStatus('idle');
    setLLMModelName(null);
    setLLMProgress(0);
  }, [setLLMStatus, setLLMModelName, setLLMProgress]);

  return {
    loadModel,
    generate,
    abort,
    unload,
    isLoaded: provider.isLoaded(),
    loadedModel: provider.getLoadedModel(),
  };
}
