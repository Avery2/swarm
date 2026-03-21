import { useState } from 'react';
import { useAppStore } from '../../store/app-store';
import { AgentCard } from './AgentCard';
import { ActivityFeed, type FeedItem } from './ActivityFeed';
import { DetailPanel } from './DetailPanel';
import type { AgentType } from '../../types/agent';
import { Bot, Settings, Cpu } from 'lucide-react';

const AGENT_IDS: AgentType[] = ['coder', 'pm', 'designer', 'general'];

export function MissionControl() {
  const agentState = useAppStore((s) => s.agentState);
  const setActiveAgent = useAppStore((s) => s.setActiveAgent);
  const setSettingsOpen = useAppStore((s) => s.setSettingsOpen);
  const llmModelName = useAppStore((s) => s.llmModelName);
  const llmStatus = useAppStore((s) => s.llmStatus);

  const [selectedAgent, setSelectedAgent] = useState<AgentType | null>(null);
  const [feedItems] = useState<FeedItem[]>([]);

  const handleAgentClick = (agentId: AgentType) => {
    setSelectedAgent(agentId);
    setActiveAgent(agentId);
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
      <div className="mission-control">
        {/* Dashboard side */}
        <div className="mission-control-dashboard">
          <h2 className="text-lg font-semibold text-text-primary mb-4">Team Dashboard</h2>

          {/* Agent grid */}
          <div className="dashboard-grid">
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
