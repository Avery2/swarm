import { useAppStore } from '../../store/app-store';
import { RECOMMENDED_MODELS } from '../../llm/engine';
import { useLLM } from '../../hooks/useLLM';
import { HardDrive, Zap, Check } from 'lucide-react';

export function ModelConfig() {
  const llmModelName = useAppStore((s) => s.llmModelName);
  const llmStatus = useAppStore((s) => s.llmStatus);
  const vramUsageMB = useAppStore((s) => s.vramUsageMB);
  const tokensPerSecond = useAppStore((s) => s.tokensPerSecond);
  const { loadModel } = useLLM();

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-text-secondary">
        Select a model to run locally in your browser via WebGPU.
      </p>

      {/* Current model info */}
      {llmModelName && (
        <div className="rounded-lg border border-border bg-surface-raised px-4 py-3">
          <div className="text-xs font-medium text-text-tertiary mb-1">Currently loaded</div>
          <div className="text-sm font-medium text-text-primary">{llmModelName}</div>
          <div className="mt-2 flex gap-4 text-xs text-text-tertiary">
            {tokensPerSecond > 0 && (
              <span className="flex items-center gap-1">
                <Zap size={11} /> {tokensPerSecond.toFixed(1)} tok/s
              </span>
            )}
            {vramUsageMB > 0 && (
              <span className="flex items-center gap-1">
                <HardDrive size={11} />{' '}
                {vramUsageMB >= 1024 ? `${(vramUsageMB / 1024).toFixed(1)} GB` : `${Math.round(vramUsageMB)} MB`}
              </span>
            )}
            <span className="capitalize">{llmStatus}</span>
          </div>
        </div>
      )}

      {/* Model list */}
      <div className="flex flex-col gap-2">
        {RECOMMENDED_MODELS.map((model) => {
          const isActive = llmModelName === model.id;
          return (
            <div
              key={model.id}
              onClick={() => loadModel(model.id)}
              className={`rounded-lg border px-4 py-3 transition-colors cursor-pointer ${
                isActive
                  ? 'border-primary-500/50 bg-primary-500/5'
                  : 'border-border bg-surface-raised hover:bg-surface-overlay'
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-text-primary">{model.name}</span>
                    <span className="rounded bg-surface-overlay px-1.5 py-0.5 text-2xs text-text-tertiary">
                      {model.size}
                    </span>
                    {isActive && <Check size={14} className="text-success-400" />}
                  </div>
                  <p className="mt-0.5 text-xs text-text-tertiary">{model.description}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-2xs text-text-tertiary">
        Models are downloaded once and cached in your browser. WebGPU (Chrome 113+) is required.
      </p>
    </div>
  );
}
