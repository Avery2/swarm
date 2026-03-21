import { useRef, useState, useCallback, type KeyboardEvent } from 'react';
import { useAppStore } from '../../store/app-store';
import { SendHorizonal } from 'lucide-react';
import type { AgentType } from '../../types/agent';

const AGENT_PLACEHOLDER: Record<AgentType, string> = {
  general: 'Ask anything...',
  coder: 'Ask the Coder agent...',
  pm: 'Ask the PM agent...',
  designer: 'Ask the Designer agent...',
};

const AGENT_BORDER: Record<AgentType, string> = {
  general: 'focus-within:border-agent-general/40',
  coder: 'focus-within:border-agent-coder/40',
  pm: 'focus-within:border-agent-pm/40',
  designer: 'focus-within:border-agent-designer/40',
};

export function ChatInput() {
  const [value, setValue] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const activeAgent = useAppStore((s) => s.activeAgent);
  const activeConversationId = useAppStore((s) => s.activeConversationId);
  const addMessage = useAppStore((s) => s.addMessage);
  const createConversation = useAppStore((s) => s.createConversation);

  const handleSend = useCallback(() => {
    const trimmed = value.trim();
    if (!trimmed) return;

    let convId = activeConversationId;
    if (!convId) {
      convId = createConversation(trimmed.slice(0, 40));
    }

    addMessage(convId, {
      conversationId: convId,
      role: 'user',
      content: trimmed,
    });

    setValue('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  }, [value, activeConversationId, addMessage, createConversation]);

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInput = () => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = Math.min(textarea.scrollHeight, 200) + 'px';
  };

  return (
    <div className="border-t border-border bg-surface px-4 py-3">
      <div className="mx-auto max-w-3xl">
        <div
          className={`flex items-end gap-2 rounded-xl border border-border bg-surface-raised px-3 py-2 transition-colors ${AGENT_BORDER[activeAgent]}`}
        >
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            onInput={handleInput}
            placeholder={AGENT_PLACEHOLDER[activeAgent]}
            rows={1}
            className="flex-1 resize-none bg-transparent text-sm text-text-primary placeholder:text-text-tertiary outline-none"
          />
          <button
            onClick={handleSend}
            disabled={!value.trim()}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary-600 text-white transition-colors hover:bg-primary-500 disabled:opacity-30 disabled:hover:bg-primary-600"
          >
            <SendHorizonal size={14} />
          </button>
        </div>
        <p className="mt-1.5 text-center text-2xs text-text-tertiary">
          Press Enter to send, Shift+Enter for new line
        </p>
      </div>
    </div>
  );
}
