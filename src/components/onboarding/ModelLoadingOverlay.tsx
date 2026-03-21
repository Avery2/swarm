import { Bot, AlertTriangle, RefreshCw } from 'lucide-react';

interface ModelLoadingOverlayProps {
  progress: number;
  error: string | null;
  onRetry: () => void;
}

export function ModelLoadingOverlay({ progress, error, onRetry }: ModelLoadingOverlayProps) {
  const percent = Math.round(progress * 100);
  const isError = !!error;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-inset/95 backdrop-blur-sm">
      <div className="w-full max-w-sm px-6 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-500/15">
          <Bot size={24} className="text-primary-400" />
        </div>

        <h2 className="text-lg font-semibold text-text-primary">
          {isError ? 'Failed to load model' : 'Setting up Swarm'}
        </h2>

        {isError ? (
          <>
            <div className="mt-3 flex items-start gap-2 rounded-lg border border-danger-500/20 bg-danger-500/10 px-4 py-3 text-left">
              <AlertTriangle size={14} className="mt-0.5 shrink-0 text-danger-400" />
              <p className="text-xs text-danger-300">{error}</p>
            </div>
            <button
              onClick={onRetry}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-500 transition-colors"
            >
              <RefreshCw size={14} />
              Retry
            </button>
          </>
        ) : (
          <>
            <p className="mt-1 text-sm text-text-secondary">
              Downloading language model... {percent}%
            </p>
            <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-surface-overlay">
              <div
                className="h-full rounded-full bg-primary-500 transition-all duration-300"
                style={{ width: `${percent}%` }}
              />
            </div>
            <p className="mt-3 text-2xs text-text-tertiary">
              First time only. Model is cached for future visits.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
