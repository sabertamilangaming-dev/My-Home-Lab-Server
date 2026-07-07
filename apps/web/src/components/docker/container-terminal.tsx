'use client';

import { useState, useRef, useEffect } from 'react';
import { Send, Terminal } from 'lucide-react';

interface ContainerTerminalProps {
  containerId: string;
}

export function ContainerTerminal({ containerId }: ContainerTerminalProps) {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState<string[]>([
    `Connected to container ${containerId}`,
    'Type commands and press Enter to execute',
    '---',
  ]);
  const [connected, setConnected] = useState(true);
  const outputEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    outputEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [output]);

  const executeCommand = (cmd: string) => {
    setOutput((prev) => [...prev, `$ ${cmd}`, `[${containerId}] Command executed: ${cmd}`, '']);
    setInput('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    executeCommand(input.trim());
  };

  return (
    <div className="glass rounded-2xl overflow-hidden">
      <div className="flex items-center gap-2 border-b border-surface-700 bg-surface-900 px-4 py-3">
        <Terminal className="h-4 w-4 text-primary-400" />
        <span className="text-sm font-medium text-surface-200">
          Terminal - {containerId}
        </span>
        <span className={`ml-auto flex items-center gap-1.5 text-xs ${
          connected ? 'text-emerald-400' : 'text-red-400'
        }`}>
          <span className={`h-1.5 w-1.5 rounded-full ${connected ? 'bg-emerald-400' : 'bg-red-400'}`} />
          {connected ? 'Connected' : 'Disconnected'}
        </span>
      </div>

      <div className="h-80 overflow-y-auto bg-surface-950 p-4 font-mono text-xs leading-relaxed">
        {output.map((line, i) => (
          <div
            key={i}
            className={`py-0.5 ${
              line.startsWith('$')
                ? 'text-emerald-400'
                : line.startsWith('---')
                  ? 'text-surface-600'
                  : 'text-surface-300'
            }`}
          >
            {line}
          </div>
        ))}
        <div ref={outputEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-surface-700 px-4 py-3">
        <span className="text-sm text-emerald-400 font-mono">$</span>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Enter command..."
          className="flex-1 bg-transparent text-sm text-surface-100 outline-none placeholder-surface-500 font-mono"
          disabled={!connected}
        />
        <button
          type="submit"
          disabled={!input.trim() || !connected}
          className="rounded-lg bg-primary-600 p-2 text-white transition-colors hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
