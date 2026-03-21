import { create } from 'zustand';
import { createUISlice, type UISlice } from './slices/ui-slice';
import { createAgentSlice, type AgentSlice } from './slices/agent-slice';
import { createConversationSlice, type ConversationSlice } from './slices/conversation-slice';
import { createLLMSlice, type LLMSlice } from './slices/llm-slice';
import { requestPersistentStorage } from '../db/schema';

export type AppStore = UISlice & AgentSlice & ConversationSlice & LLMSlice;

export const useAppStore = create<AppStore>()((...a) => ({
  ...createUISlice(...a),
  ...createAgentSlice(...a),
  ...createConversationSlice(...a),
  ...createLLMSlice(...a),
}));

export async function initializeStore(): Promise<void> {
  await requestPersistentStorage();

  const lastAgent = localStorage.getItem('swarm-last-agent');
  if (lastAgent && ['coder', 'pm', 'designer', 'general'].includes(lastAgent)) {
    useAppStore.getState().setActiveAgent(lastAgent as AppStore['activeAgent']);
  }

  await useAppStore.getState().hydrateConversations();
}
