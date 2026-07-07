'use client';

import { useState } from 'react';
import { ChevronDown, Bot } from 'lucide-react';

const MODELS = [
  { id: 'gpt-4', name: 'GPT-4', provider: 'OpenAI' },
  { id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo', provider: 'OpenAI' },
  { id: 'claude-3-opus', name: 'Claude 3 Opus', provider: 'Anthropic' },
  { id: 'claude-3-sonnet', name: 'Claude 3 Sonnet', provider: 'Anthropic' },
  { id: 'llama-3-70b', name: 'Llama 3 70B', provider: 'Meta' },
  { id: 'mixtral-8x7b', name: 'Mixtral 8x7B', provider: 'Mistral' },
];

interface ModelSelectorProps {
  selected: string;
  onSelect: (id: string) => void;
}

export function ModelSelector({ selected, onSelect }: ModelSelectorProps) {
  const [open, setOpen] = useState(false);
  const currentModel = MODELS.find((m) => m.id === selected) || MODELS[0];

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 rounded-lg border border-surface-700 bg-surface-800/50 px-3 py-2 text-sm text-surface-300 transition-colors hover:bg-surface-700"
      >
        <Bot className="h-4 w-4 text-primary-400" />
        {currentModel.name}
        <ChevronDown className={`h-3 w-3 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full z-20 mt-1 w-56 rounded-xl border border-surface-700 bg-surface-900 py-1 shadow-xl">
            {MODELS.map((model) => (
              <button
                key={model.id}
                onClick={() => {
                  onSelect(model.id);
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-3 px-4 py-2.5 text-sm transition-colors ${
                  selected === model.id
                    ? 'bg-primary-600/20 text-primary-400'
                    : 'text-surface-300 hover:bg-surface-800'
                }`}
              >
                <div className="flex-1 text-left">
                  <p className="font-medium">{model.name}</p>
                  <p className="text-xs text-surface-500">{model.provider}</p>
                </div>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
