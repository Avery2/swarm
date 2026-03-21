import { useState, useMemo } from 'react';
import { useAppStore, switchAgent } from '../../store/app-store';
import { AgentCard } from './AgentCard';
import { ActivityFeed, type FeedItem } from './ActivityFeed';
import { DetailPanel } from './DetailPanel';
import { WorkspacePanel } from '../artifacts/WorkspacePanel';
import { DecisionBadge } from './DecisionBadge';
import type { AgentType } from '../../types/agent';
import { Bot, Settings, Cpu } from 'lucide-react';

const AGENT_IDS: AgentType[] = ['manager', 'coder', 'pm', 'designer', 'general'];

export function MissionControl() {
  const agentState = useAppStore((s) => s.agentState);
  const setSettingsOpen = useAppStore((s) => s.setSettingsOpen);
  const llmModelName = useAppStore((s) => s.llmModelName);
  const llmStatus = useAppStore((s) => s.llmStatus);

  const conversations = useAppStore((s) => s.conversations);
  const [selectedAgent, setSelectedAgent] = useState<AgentType | null>(null);

  const feedItems = useMemo(() => {
    const items: FeedItem[] = [];
    for (const conv of conversations) {
      for (const msg of conv.messages) {
        const agentId = msg.agentType ?? conv.activeAgent ?? 'general';
        if (msg.role === 'user') {
          items.push({
            id: msg.id,
            agentId,
            action: 'received message',
            detail: msg.content.slice(0, 80),
            timestamp: msg.timestamp,
          });
        } else if (msg.role === 'assistant') {
          items.push({
            id: msg.id,
            agentId,
            action: 'replied',
            detail: msg.content.slice(0, 80),
            timestamp: msg.timestamp,
          });
        } else if (msg.role === 'tool') {
          const toolId = msg.toolCall?.toolId ?? 'tool';
          items.push({
            id: msg.id,
            agentId,
            action: `called ${toolId}`,
            detail: msg.toolResult?.success ? 'success' : msg.toolResult?.error?.slice(0, 60),
            timestamp: msg.timestamp,
          });
        }
      }
    }
    items.sort((a, b) => b.timestamp - a.timestamp);
    return items.slice(0, 50);
  }, [conversations]);

  const handleAgentClick = (agentId: AgentType) => {
    setSelectedAgent(agentId);
    switchAgent(agentId);
  };

  const statusColor =
    llmStatus === 'ready'
      ? 'text-success-400'
      : llmStatus === 'loading'
        ? 'text-info-400'
        : llmStatus === 'error'
          ? 'text-danger-400'
          : 'text-text-tertiary';

  return (
    <div className="flex h-screen flex-col bg-surface-inset">
      {/* Top bar */}
      <header className="flex h-11 shrink-0 items-center justify-between border-b border-border bg-surface px-4">
        <div className="flex items-center gap-2">
          <div className="h-6 w-6 rounded-md bg-primary-500 flex items-center justify-center">
            <Bot size={14} className="text-white" />
          </div>
          <span className="text-sm font-semibold text-text-primary tracking-tight">Swarm</span>
        </div>
        <div className="flex items-center gap-3">
          <span className={`flex items-center gap-1.5 text-2xs ${statusColor}`}>
            <Cpu size={11} />
            {llmModelName || 'No model'}
          </span>
          <button
            onClick={() => setSettingsOpen(true)}
            className="rounded-md p-1.5 text-text-tertiary hover:bg-surface-raised hover:text-text-secondary transition-colors"
          >
            <Settings size={16} />
          </button>
        </div>
      </header>

      {/* Mission control split */}
      <div className="flex h-[calc(100dvh-3rem)] overflow-hidden">
        {/* Dashboard side */}
        <div className="flex-1 overflow-y-auto p-6 min-w-0">
          <div className="flex items-center gap-3 mb-4">
            <h2 className="text-lg font-semibold text-text-primary">Team Dashboard</h2>
            <DecisionBadge />
          </div>

          {/* Agent grid */}
          <div className="grid grid-cols-2 gap-4 max-md:grid-cols-1">
            {AGENT_IDS.map((agentId) => (
              <AgentCard
                key={agentId}
                agentId={agentId}
                state={agentState[agentId]}
                isSelected={selectedAgent === agentId}
                toolCount={0}
                tokenCount={0}
                maxTokens={4096}
                onClick={() => handleAgentClick(agentId)}
              />
            ))}
          </div>

          {/* Artifacts workspace */}
          <WorkspacePanel />

          {/* Activity feed */}
          <ActivityFeed items={feedItems} />
        </div>

        {/* Detail panel */}
        {selectedAgent && (
          <DetailPanel
            agentId={selectedAgent}
            onClose={() => setSelectedAgent(null)}
          />
        )}
      </div>
    </div>
  );
}
