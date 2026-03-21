import type { StateCreator } from 'zustand';
import type { Conversation } from '../../types/conversation';
import type { Message } from '../../types/message';
import { nanoid } from 'nanoid';
import { conversationRepo } from '../../db/repositories/conversations';
import { messageRepo } from '../../db/repositories/messages';

export interface ConversationSlice {
  conversations: Conversation[];
  activeConversationId: string | null;

  createConversation: (title?: string) => string;
  setActiveConversation: (id: string | null) => void;
  deleteConversation: (id: string) => void;
  addMessage: (conversationId: string, message: Omit<Message, 'id' | 'timestamp'>) => void;
  getActiveConversation: () => Conversation | undefined;
  hydrateConversations: () => Promise<void>;
}

export const createConversationSlice: StateCreator<ConversationSlice, [], [], ConversationSlice> = (
  set,
  get,
) => ({
  conversations: [],
  activeConversationId: null,

  createConversation: (title) => {
    const id = nanoid();
    const now = Date.now();
    const conversation: Conversation = {
      id,
      title: title || 'New conversation',
      messages: [],
      activeAgent: 'general',
      createdAt: now,
      updatedAt: now,
    };
    set((s) => ({
      conversations: [conversation, ...s.conversations],
      activeConversationId: id,
    }));
    conversationRepo.create(conversation).catch(console.error);
    return id;
  },

  setActiveConversation: (id) => {
    set({ activeConversationId: id });
    if (id) {
      localStorage.setItem('swarm-last-conversation', id);
    }
  },

  deleteConversation: (id) => {
    set((s) => ({
      conversations: s.conversations.filter((c) => c.id !== id),
      activeConversationId: s.activeConversationId === id ? null : s.activeConversationId,
    }));
    conversationRepo.remove(id).catch(console.error);
  },

  addMessage: (conversationId, message) => {
    const fullMessage: Message = {
      ...message,
      id: nanoid(),
      timestamp: Date.now(),
    };
    set((s) => ({
      conversations: s.conversations.map((c) =>
        c.id === conversationId
          ? {
              ...c,
              messages: [...c.messages, fullMessage],
              updatedAt: fullMessage.timestamp,
            }
          : c,
      ),
    }));
    // Write-through: persist message and update conversation timestamp
    messageRepo.add(fullMessage).catch(console.error);
    conversationRepo
      .update(conversationId, { updatedAt: fullMessage.timestamp })
      .catch(console.error);
  },

  getActiveConversation: () => {
    const state = get();
    return state.conversations.find((c) => c.id === state.activeConversationId);
  },

  hydrateConversations: async () => {
    const convRows = await conversationRepo.getAll();
    const conversations: Conversation[] = await Promise.all(
      convRows.map(async (conv) => {
        const messages = await messageRepo.getByConversation(conv.id);
        return { ...conv, messages };
      }),
    );
    const lastId = localStorage.getItem('swarm-last-conversation');
    const activeId = conversations.find((c) => c.id === lastId) ? lastId : (conversations[0]?.id ?? null);
    set({ conversations, activeConversationId: activeId });
  },
});
