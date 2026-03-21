import type { AgentType, AgentRuntimeState } from '../../types/agent';
import { Bot, Code2, ClipboardList, Palette, Wrench, Zap } from 'lucide-react';

const AGENT_META: Record<AgentType, { icon: typeof Bot; label: string; cardClass: string }> = {
  coder: { icon: Code2, label: 'Coder', cardClass: 'agent-card-coder' },
  pm: { icon: ClipboardList, label: 'PM', cardClass: 'agent-card-pm' },
  designer: { icon: Palette, label: 'Designer', cardClass: 'agent-card-designer' },
  general: { icon: Bot, label: 'General', cardClass: 'agent-card-general' },
};

interface AgentCardProps {
  agentId: AgentType;
  state: AgentRuntimeState;
  isSelected: boolean;
  lastMessage?: string;
  toolCount: number;
  tokenCount: number;
  maxTokens: number;
  onClick: () => void;
}

export function AgentCard({
  agentId,
  state,
  isSelected,
  lastMessage,
  toolCount,
  tokenCount,
  maxTokens,
  onClick,
}: AgentCardProps) {
  const meta = AGENT_META[agentId];
  const Icon = meta.icon;

  const statusLabel = state.isThinking
    ? 'Thinking...'
    : state.currentIteration > 0
      ? `Working (${state.currentIteration} iterations)`
      : 'Idle';

  const dotClass = state.isThinking
    ? 'agent-dot agent-dot-thinking'
    : state.currentIteration > 0
      ? 'agent-dot agent-dot-responding'
      : 'agent-dot agent-dot-idle';

  const stateClass = state.isThinking
    ? 'agent-card-thinking'
    : state.currentIteration > 0
      ? 'agent-card-working'
      : 'agent-card-idle';

  return (
    <div
      onClick={onClick}
      className={`agent-card ${meta.cardClass} ${stateClass} ${isSelected ? 'agent-card-active' : ''}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Icon size={16} className="text-text-secondary" />
          <span className="text-sm font-semibold text-text-primary">{meta.label}</span>
        </div>
        <span className={dotClass} />
      </div>

      {/* Status / last message */}
      <p className="text-xs text-text-secondary line-clamp-2 mb-3 min-h-[2rem]">
        {lastMessage || statusLabel}
      </p>

      {/* Progress bar if working */}
      {state.currentIteration > 0 && (
        <div className={`progress-bar mb-3 progress-bar-${agentId}`}>
          <div
            className="progress-bar-fill"
            style={{ width: `${Math.min((state.currentIteration / 8) * 100, 100)}%` }}
          />
        </div>
      )}

      {/* Thinking shimmer */}
      {state.isThinking && state.currentIteration === 0 && (
        <div className="thinking-shimmer h-1.5 rounded-full mb-3" />
      )}

      {/* Footer metrics */}
      <div className="flex items-center gap-4 pt-2 border-t border-border-subtle">
        <span className="metric-chip">
          <Wrench size={10} /> {toolCount} active
        </span>
        <span className="metric-chip">
          <Zap size={10} /> {tokenCount}/{maxTokens}
        </span>
      </div>
    </div>
  );
}
