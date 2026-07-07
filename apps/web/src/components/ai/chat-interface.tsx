'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Plus, MessageSquare, Trash2 } from 'lucide-react';
import { ChatMessage } from './chat-message';
import { ModelSelector } from './model-selector';

interface Conversation {
  id: string;
  title: string;
  messages: { role: 'user' | 'assistant'; content: string; timestamp: string }[];
  model: string;
}

export function ChatInterface() {
  const [conversations, setConversations] = useState<Conversation[]>([
    {
      id: '1',
      title: 'Getting Started',
      messages: [
        { role: 'assistant', content: 'Hello! I\'m your HomelabOS AI assistant. How can I help you manage your homelab today?', timestamp: new Date().toLocaleTimeString() },
      ],
      model: 'gpt-4',
    },
  ]);
  const [activeConversation, setActiveConversation] = useState('1');
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [selectedModel, setSelectedModel] = useState('gpt-4');
  const [showSidebar, setShowSidebar] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const current = conversations.find((c) => c.id === activeConversation) ?? conversations[0];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [current?.messages]);

  const handleSend = async () => {
    if (!input.trim() || !current) return;

    const userMsg = {
      role: 'user' as const,
      content: input.trim(),
      timestamp: new Date().toLocaleTimeString(),
    };

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation
          ? { ...c, messages: [...c.messages, userMsg] }
          : c
      )
    );
    setInput('');
    setIsTyping(true);

    setTimeout(() => {
      const assistantMsg = {
        role: 'assistant' as const,
        content: `I received your message: "${userMsg.content}". I'm analyzing the homelab data and will provide assistance shortly.`,
        timestamp: new Date().toLocaleTimeString(),
      };
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversation
            ? { ...c, messages: [...c.messages, assistantMsg] }
            : c
        )
      );
      setIsTyping(false);
    }, 1500);
  };

  const newConversation = () => {
    const id = String(Date.now());
    setConversations((prev) => [
      ...prev,
      {
        id,
        title: `Conversation ${prev.length + 1}`,
        messages: [{ role: 'assistant', content: 'How can I help you?', timestamp: new Date().toLocaleTimeString() }],
        model: selectedModel,
      },
    ]);
    setActiveConversation(id);
  };

  const deleteConversation = (id: string) => {
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (activeConversation === id) {
      const remaining = conversations.filter((c) => c.id !== id);
      setActiveConversation(remaining[0]?.id ?? '');
    }
  };

  return (
    <div className="flex h-full gap-4">
      <AnimatePresence>
        {showSidebar && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 280, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            className="glass shrink-0 rounded-2xl overflow-hidden"
          >
            <div className="border-b border-surface-700 p-4">
              <button
                onClick={newConversation}
                className="flex w-full items-center gap-2 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-700"
              >
                <Plus className="h-4 w-4" />
                New Conversation
              </button>
            </div>
            <div className="overflow-y-auto p-2 space-y-1">
              {conversations.map((conv) => (
                <div
                  key={conv.id}
                  className={`group flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm cursor-pointer transition-colors ${
                    activeConversation === conv.id
                      ? 'bg-primary-600/20 text-primary-400'
                      : 'text-surface-400 hover:bg-surface-800'
                  }`}
                  onClick={() => setActiveConversation(conv.id)}
                >
                  <MessageSquare className="h-4 w-4 shrink-0" />
                  <span className="flex-1 truncate">{conv.title}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteConversation(conv.id);
                    }}
                    className="shrink-0 rounded p-1 opacity-0 group-hover:opacity-100 hover:bg-surface-700 text-surface-500 hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-1 flex-col">
        <div className="mb-4 flex items-center justify-between">
          <button
            onClick={() => setShowSidebar(!showSidebar)}
            className="text-sm text-primary-400 hover:text-primary-300"
          >
            {showSidebar ? 'Hide sidebar' : 'Show sidebar'}
          </button>
          <ModelSelector selected={selectedModel} onSelect={setSelectedModel} />
        </div>

        <div className="glass flex-1 overflow-hidden rounded-2xl flex flex-col">
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {current?.messages.map((msg, i) => (
              <ChatMessage
                key={i}
                role={msg.role}
                content={msg.content}
                timestamp={msg.timestamp}
              />
            ))}

            {isTyping && (
              <div className="flex gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-600/20">
                  <div className="h-4 w-4 animate-pulse rounded-full bg-primary-400" />
                </div>
                <div className="glass rounded-2xl px-4 py-3">
                  <div className="flex gap-1">
                    <span className="h-2 w-2 animate-bounce rounded-full bg-surface-400" style={{ animationDelay: '0s' }} />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-surface-400" style={{ animationDelay: '0.15s' }} />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-surface-400" style={{ animationDelay: '0.3s' }} />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="border-t border-surface-700 p-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-3"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about your homelab..."
                className="flex-1 rounded-lg border border-surface-700 bg-surface-800/50 px-4 py-3 text-sm text-surface-100 placeholder-surface-500 outline-none focus:border-primary-500"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                className="rounded-lg bg-primary-600 p-3 text-white transition-colors hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
