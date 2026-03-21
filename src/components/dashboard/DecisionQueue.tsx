import { useEffect } from 'react';
import { useAppStore } from '../../store/app-store';
import { DecisionCard } from './DecisionCard';
import { AlertCircle } from 'lucide-react';

const RESOLVED_TIMEOUT_MS = 5000;

interface DecisionQueueProps {
  onResolve: (decisionId: string, optionId: string) => void;
}

export function DecisionQueue({ onResolve }: DecisionQueueProps) {
  const decisions = useAppStore((s) => s.decisions);
  const clearResolved = useAppStore((s) => s.clearResolved);

  const pending = decisions.filter((d) => d.status === 'pending');
  const resolved = decisions.filter((d) => d.status !== 'pending');

  // Auto-clear resolved decisions after a delay
  useEffect(() => {
    if (resolved.length === 0) return;
    const timer = setTimeout(() => clearResolved(), RESOLVED_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [resolved.length, clearResolved]);

  if (decisions.length === 0) return null;

  return (
    <div className="mb-6">
      <div className="flex items-center gap-2 mb-3">
        <AlertCircle size={16} className="text-warning-400" />
        <h3 className="text-sm font-semibold text-text-primary">Decisions</h3>
        {pending.length > 0 && (
          <span className="rounded-full bg-warning-500/20 text-warning-400 px-2 py-0.5 text-2xs font-bold tabular-nums">
            {pending.length}
          </span>
        )}
      </div>
      <div className="grid gap-3">
        {decisions.map((decision) => (
          <DecisionCard
            key={decision.id}
            decision={decision}
            onResolve={onResolve}
          />
        ))}
      </div>
    </div>
  );
}
