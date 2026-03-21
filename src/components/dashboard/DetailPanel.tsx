import type { AgentType } from '../../types/agent';
import { useAppStore } from '../../store/app-store';
import { MessageList } from '../chat/MessageList';
import { ChatInput } from '../chat/ChatInput';
import { X, Bot, Code2, ClipboardList, Palette } from 'lucide-react';

const AGENT_META: Record<AgentType, { icon: typeof Bot; label: string; badgeClass: string }> = {
  coder: { icon: Code2, label: 'Coder', badgeClass: 'agent-badge-coder' },
  pm: { icon: ClipboardList, label: 'PM', badgeClass: 'agent-badge-pm' },
  designer: { icon: Palette, label: 'Designer', badgeClass: 'agent-badge-designer' },
  general: { icon: Bot, label: 'General', badgeClass: 'agent-badge-general' },
};

interface DetailPanelProps {
  agentId: AgentType;
  onClose: () => void;
}

export function DetailPanel({ agentId, onClose }: DetailPanelProps) {
  const meta = AGENT_META[agentId];
  const Icon = meta.icon;
  const agentState = useAppStore((s) => s.agentState[agentId]);

  const statusLabel = agentState.isThinking
    ? 'Thinking'
    : agentState.currentIteration > 0
      ? 'Working'
      : 'Idle';

  const dotClass = agentState.isThinking
    ? 'agent-dot agent-dot-thinking'
    : agentState.currentIteration > 0
      ? 'agent-dot agent-dot-responding'
      : 'agent-dot agent-dot-idle';

  return (
    <div className="mission-control-detail animate-slide-in-right">
      {/* Header */}
      <div className="detail-panel-header">
        <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${meta.badgeClass}`}>
          <Icon size={16} />
        </span>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-text-primary">{meta.label} Agent</span>
            <span className={dotClass} />
            <span className="text-2xs text-text-tertiary">{statusLabel}</span>
          </div>
        </div>
        <button
          onClick={onClose}
          className="rounded-md p-1.5 text-text-tertiary hover:bg-surface-raised hover:text-text-secondary transition-colors"
        >
          <X size={16} />
        </button>
      </div>

      {/* Chat thread */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <MessageList />
        <ChatInput />
      </div>
    </div>
  );
}
