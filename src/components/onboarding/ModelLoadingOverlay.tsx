import { useEffect, useState, useCallback } from 'react';
import { Bot, AlertTriangle, RefreshCw, Download, HardDrive, X, Check, Trash2, Loader2, Play } from 'lucide-react';
import type { LLMStatus } from '../../store/slices/llm-slice';
import {
  getStorageUsage,
  listCachedModels,
  clearAllModelCaches,
  clearSpecificModelCache,
  type CachedModelInfo,
} from '../../utils/storage-cleanup';

/** Approximate download size in bytes for display purposes */
const MODEL_SIZE_BYTES = 4 * 1024 * 1024 * 1024; // ~4 GB for most models

interface ModelLoadingOverlayProps {
  status: LLMStatus;
  progress: number;
  error: string | null;
  /** True when this is a first-ever visit (no cached model) */
  isFirstRun: boolean;
  onStart: () => void;
  onCancel: () => void;
  onRetry: () => void;
}

export function ModelLoadingOverlay({
  status,
  progress,
  error,
  isFirstRun,
  onStart,
  onCancel,
  onRetry,
}: ModelLoadingOverlayProps) {
  const [storageInfo, setStorageInfo] = useState<{ free: number; total: number } | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [wasLoading, setWasLoading] = useState(false);
  const [cachedModels, setCachedModels] = useState<CachedModelInfo[]>([]);
  const [clearing, setClearing] = useState(false);
  const [showStorageWarning, setShowStorageWarning] = useState(false);

  const percent = Math.round(progress * 100);
  const downloadedMB = Math.round((progress * MODEL_SIZE_BYTES) / (1024 * 1024));
  const totalMB = Math.round(MODEL_SIZE_BYTES / (1024 * 1024));
  const isIdle = status === 'idle';
  const isLoading = status === 'loading';
  const isError = status === 'error';
  const isReady = status === 'ready';

  // Track if we were loading (to show success state)
  useEffect(() => {
    if (isLoading) setWasLoading(true);
  }, [isLoading]);

  const refreshStorageInfo = useCallback(async () => {
    const usage = await getStorageUsage();
    if (usage) {
      setStorageInfo({ free: usage.availableBytes, total: usage.quotaBytes });
      // Show warning if less than 1.5x model size available
      if (usage.availableBytes < MODEL_SIZE_BYTES * 1.5) {
        setShowStorageWarning(true);
      }
    }
    const models = await listCachedModels();
    setCachedModels(models.filter((m) => m.cached));
  }, []);

  // Check available storage on mount
  useEffect(() => {
    refreshStorageInfo();
  }, [refreshStorageInfo]);

  const handleClearModel = async (modelId: string) => {
    setClearing(true);
    try {
      console.log(`[swarm] UI: clearing model cache for ${modelId}`);
      await clearSpecificModelCache(modelId);
      await refreshStorageInfo();
      console.log('[swarm] UI: model cache cleared successfully');
    } finally {
      setClearing(false);
    }
  };

  const handleClearAll = async () => {
    setClearing(true);
    try {
      console.log('[swarm] UI: clearing all cached data');
      await clearAllModelCaches();
      await refreshStorageInfo();
      console.log('[swarm] UI: all caches cleared successfully');
    } finally {
      setClearing(false);
    }
  };

  // Show success briefly when model finishes loading (only if we saw the download)
  useEffect(() => {
    if (isReady && wasLoading) {
      setShowSuccess(true);
      const timer = setTimeout(() => setShowSuccess(false), 1500);
      return () => clearTimeout(timer);
    }
  }, [isReady, wasLoading]);

  // Don't render overlay at all when:
  // - Model is ready and no success animation pending
  // - Model is ready on a return visit (auto-loaded from cache, no download was shown)
  if (isReady && !showSuccess) return null;
  // Don't show if idle but not first run (return visit, about to auto-load)
  if (isIdle && !isFirstRun) return null;
  // Don't show during generating
  if (status === 'generating') return null;

  const freeGB = storageInfo ? (storageInfo.free / (1024 * 1024 * 1024)).toFixed(1) : null;
  const lowStorage = storageInfo ? storageInfo.free < MODEL_SIZE_BYTES * 3 : false;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-inset/95 backdrop-blur-sm">
      <div className="w-full max-w-md px-6 text-center">
        {/* Logo */}
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-500/15">
          {showSuccess ? (
            <Check size={28} className="text-success-400" />
          ) : (
            <Bot size={28} className="text-primary-400" />
          )}
        </div>

        {/* --- Success state --- */}
        {showSuccess && (
          <>
            <h2 className="text-xl font-semibold text-text-primary">Ready</h2>
            <p className="mt-1 text-sm text-text-secondary">Model loaded. Starting Swarm...</p>
          </>
        )}

        {/* --- Initial setup (idle, first visit) --- */}
        {isIdle && !showSuccess && (
          <>
            <h2 className="text-xl font-semibold text-text-primary">Welcome to Swarm</h2>
            <p className="mt-2 text-sm text-text-secondary leading-relaxed">
              Swarm runs AI entirely in your browser. A one-time download of <strong className="text-text-primary">~2 GB</strong> is needed
              to set up the language model.
            </p>

            {/* Storage info */}
            {freeGB && (
              <div className={`mt-4 flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-xs ${
                lowStorage
                  ? 'border-warning-500/30 bg-warning-500/10 text-warning-300'
                  : 'border-border bg-surface-raised text-text-secondary'
              }`}>
                <HardDrive size={13} />
                <span>
                  {freeGB} GB available
                  {lowStorage && ' -- storage may be tight'}
                </span>
              </div>
            )}

            {lowStorage && (
              <p className="mt-2 text-2xs text-warning-300">
                We recommend at least 6 GB free for comfortable use. Consider freeing up space first.
              </p>
            )}

            {/* Show cached models — always visible when models are cached */}
            {cachedModels.length > 0 && (
              <div className={`mt-4 rounded-lg border p-3 text-left ${
                showStorageWarning
                  ? 'border-warning-500/30 bg-warning-500/5'
                  : 'border-border bg-surface-raised'
              }`}>
                <p className={`text-xs font-medium mb-2 ${showStorageWarning ? 'text-warning-300' : 'text-text-secondary'}`}>
                  {showStorageWarning ? 'Free up space by clearing cached models:' : 'Cached models:'}
                </p>
                <div className="flex flex-col gap-1.5">
                  {cachedModels.map((m) => (
                    <div key={m.modelId} className="flex items-center justify-between text-xs">
                      <span className="text-text-secondary truncate">
                        {m.name} {m.cacheSize && <span className="text-text-tertiary">({m.cacheSize})</span>}
                      </span>
                      <button
                        onClick={() => handleClearModel(m.modelId)}
                        disabled={clearing}
                        className="shrink-0 ml-2 flex items-center gap-1 rounded px-2 py-0.5 text-2xs text-text-tertiary hover:bg-surface-overlay hover:text-text-secondary disabled:opacity-40"
                      >
                        <Trash2 size={10} />
                        Clear
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  onClick={handleClearAll}
                  disabled={clearing}
                  className="mt-2 flex items-center gap-1 rounded px-2 py-1 text-2xs text-danger-300 hover:bg-danger-500/10 disabled:opacity-40"
                >
                  {clearing ? <Loader2 size={10} className="animate-spin" /> : <Trash2 size={10} />}
                  Clear all cached data
                </button>
              </div>
            )}

            <button
              onClick={onStart}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 px-4 py-3 text-sm font-medium text-white hover:bg-primary-500 transition-colors"
            >
              {cachedModels.length > 0 ? (
                <>
                  <Play size={16} />
                  Start
                </>
              ) : (
                <>
                  <Download size={16} />
                  Download & Start
                </>
              )}
            </button>

            <p className="mt-3 text-2xs text-text-tertiary">
              {cachedModels.length > 0
                ? 'A cached model is available. No download needed.'
                : 'No data leaves your device. The model is cached for instant loading on future visits.'}
            </p>
          </>
        )}

        {/* --- Downloading --- */}
        {isLoading && !showSuccess && (
          <>
            <h2 className="text-lg font-semibold text-text-primary">Downloading model</h2>
            <p className="mt-1 text-sm text-text-secondary">
              {formatMB(downloadedMB)} / {formatMB(totalMB)}
            </p>

            {/* Progress bar */}
            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-surface-overlay">
              <div
                className="h-full rounded-full bg-primary-500 transition-all duration-300"
                style={{ width: `${percent}%` }}
              />
            </div>

            <div className="mt-2 flex items-center justify-between text-2xs text-text-tertiary">
              <span>{percent}%</span>
              <span>Cached after first download</span>
            </div>

            <button
              onClick={onCancel}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs text-text-tertiary hover:bg-surface-overlay hover:text-text-secondary transition-colors"
            >
              <X size={12} />
              Cancel
            </button>
          </>
        )}

        {/* --- Error --- */}
        {isError && !showSuccess && (
          <>
            <h2 className="text-lg font-semibold text-text-primary">Download failed</h2>

            <div className="mt-3 flex items-start gap-2 rounded-lg border border-danger-500/20 bg-danger-500/10 px-4 py-3 text-left">
              <AlertTriangle size={14} className="mt-0.5 shrink-0 text-danger-400" />
              <p className="text-xs text-danger-300">{error}</p>
            </div>

            <button
              onClick={onRetry}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-500 transition-colors"
            >
              <RefreshCw size={14} />
              Retry
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function formatMB(mb: number): string {
  if (mb >= 1024) return `${(mb / 1024).toFixed(1)} GB`;
  return `${mb} MB`;
}
