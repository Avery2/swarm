import type { Decision, DecisionOption } from '../../types/decision';
import type { AgentType } from '../../types/agent';
import { Bot, Briefcase, Code2, ClipboardList, Palette, Clock } from 'lucide-react';

const AGENT_META: Record<AgentType, { icon: typeof Bot; label: string; color: string; bgAccent: string }> = {
  manager: { icon: Briefcase, label: 'Manager', color: 'text-primary-400', bgAccent: 'bg-primary-500/10' },
  coder: { icon: Code2, label: 'Coder', color: 'text-agent-coder', bgAccent: 'bg-agent-coder/10' },
  pm: { icon: ClipboardList, label: 'PM', color: 'text-agent-pm', bgAccent: 'bg-agent-pm/10' },
  designer: { icon: Palette, label: 'Designer', color: 'text-agent-designer', bgAccent: 'bg-agent-designer/10' },
  general: { icon: Bot, label: 'General', color: 'text-agent-general', bgAccent: 'bg-agent-general/10' },
};

const VARIANT_CLASSES: Record<DecisionOption['variant'], string> = {
  primary: 'bg-success-500/15 text-success-400 hover:bg-success-500/25',
  danger: 'bg-danger-500/10 text-danger-400 hover:bg-danger-500/20',
  neutral: 'bg-surface-overlay text-text-secondary hover:bg-surface-inset hover:text-text-primary',
};

interface DecisionCardProps {
  decision: Decision;
  onResolve: (decisionId: string, optionId: string) => void;
}

export function DecisionCard({ decision, onResolve }: DecisionCardProps) {
  const meta = AGENT_META[decision.agentType];
  const Icon = meta.icon;
  const isResolved = decision.status !== 'pending';

  const elapsed = Math.round((Date.now() - decision.createdAt) / 1000);
  const timeLabel = elapsed < 60 ? `${elapsed}s ago` : `${Math.round(elapsed / 60)}m ago`;

  return (
    <div
      className={`rounded-xl border border-border bg-surface-raised overflow-hidden transition-all duration-300 ${
        isResolved ? 'opacity-50 scale-[0.98]' : ''
      }`}
    >
      {/* Header with agent accent */}
      <div className={`flex items-center gap-2.5 px-4 py-2.5 border-b border-border-subtle ${meta.bgAccent}`}>
        <Icon size={14} className={meta.color} />
        <span className="text-sm font-medium text-text-primary flex-1">{decision.title}</span>
        <span className="flex items-center gap-1 text-2xs text-text-tertiary">
          <Clock size={10} />
          {timeLabel}
        </span>
        {isResolved && (
          <span
            className={`rounded-full px-2 py-0.5 text-2xs font-medium ${
              decision.status === 'approved'
                ? 'bg-success-500/15 text-success-400'
                : 'bg-danger-500/15 text-danger-400'
            }`}
          >
            {decision.status.charAt(0).toUpperCase() + decision.status.slice(1)}
          </span>
        )}
      </div>

      {/* Body */}
      <div className="px-4 py-3">
        <p className="text-sm text-text-secondary leading-relaxed">{decision.description}</p>
      </div>

      {/* Actions */}
      {!isResolved && (
        <div className="border-t border-border-subtle px-4 py-2.5">
          <div className="flex items-center gap-2 flex-wrap">
            {decision.options.map((opt) => (
              <button
                key={opt.id}
                onClick={() => onResolve(decision.id, opt.id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${VARIANT_CLASSES[opt.variant]}`}
              >
                {opt.label}
                {opt.tier && (
                  <span className="text-2xs opacity-60">({opt.tier})</span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
