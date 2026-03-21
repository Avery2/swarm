import { useEffect, useState } from 'react';
import { useAppStore } from '../store/app-store';
import { AppLayout } from '../components/layout/AppLayout';
import { Header } from '../components/layout/Header';
import { ChatPanel } from '../components/chat/ChatPanel';
import { SettingsPanel } from '../components/settings/SettingsPanel';
import { MissionControl } from '../components/dashboard/MissionControl';
import { checkWebGPUSupport } from '../llm/engine';
import type { AgentType } from '../types/agent';
import { AlertTriangle } from 'lucide-react';

const AGENT_KEYS: AgentType[] = ['general', 'coder', 'pm', 'designer'];

export function App() {
  const setActiveAgent = useAppStore((s) => s.setActiveAgent);
  const theme = useAppStore((s) => s.theme);
  const viewMode = useAppStore((s) => s.viewMode);
  const [webGPUError, setWebGPUError] = useState<string | null>(null);

  // Apply theme class on mount
  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light');
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  // Check WebGPU support on mount
  useEffect(() => {
    checkWebGPUSupport().then((result) => {
      if (!result.supported) {
        setWebGPUError(result.error ?? 'WebGPU is not supported in this browser.');
      }
    });
  }, []);

  // Keyboard shortcuts: Cmd+1..4 for agent switching
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key >= '1' && e.key <= '4') {
        e.preventDefault();
        const idx = parseInt(e.key, 10) - 1;
        const agent = AGENT_KEYS[idx];
        if (agent) {
          setActiveAgent(agent);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setActiveAgent]);

  return (
    <>
      {viewMode === 'dashboard' ? (
        <>
          {webGPUError && <WebGPUBanner message={webGPUError} onDismiss={() => setWebGPUError(null)} />}
          <MissionControl />
        </>
      ) : (
        <AppLayout
          main={
            <>
              <Header />
              {webGPUError && <WebGPUBanner message={webGPUError} onDismiss={() => setWebGPUError(null)} />}
              <ChatPanel />
            </>
          }
        />
      )}
      <SettingsPanel />
    </>
  );
}

function WebGPUBanner({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  return (
    <div className="flex items-center gap-3 border-b border-warning-500/20 bg-warning-500/10 px-4 py-2.5">
      <AlertTriangle size={16} className="shrink-0 text-warning-400" />
      <p className="flex-1 text-sm text-warning-300">{message}</p>
      <button
        onClick={onDismiss}
        className="shrink-0 rounded px-2 py-0.5 text-xs text-text-tertiary hover:bg-surface-raised hover:text-text-secondary transition-colors"
      >
        Dismiss
      </button>
    </div>
  );
}
