'use client';

import { useState, useRef, useEffect } from 'react';
import { Search, Download, Pause, Play } from 'lucide-react';
import { useRealtime } from '@/hooks/use-realtime';

interface ContainerLogsProps {
  containerId: string;
}

export function ContainerLogs({ containerId }: ContainerLogsProps) {
  const [search, setSearch] = useState('');
  const [autoScroll, setAutoScroll] = useState(true);
  const [paused, setPaused] = useState(false);
  const logEndRef = useRef<HTMLDivElement>(null);
  const logs = useRealtime(`docker:logs:${containerId}`, []) as string[];

  const filtered = search
    ? logs.filter((line) => line.toLowerCase().includes(search.toLowerCase()))
    : logs;

  useEffect(() => {
    if (autoScroll && logEndRef.current) {
      logEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [filtered.length, autoScroll]);

  const download = () => {
    const blob = new Blob([filtered.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `container-${containerId}-logs.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="glass rounded-2xl">
      <div className="flex items-center gap-3 border-b border-surface-700 px-4 py-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search logs..."
            className="w-full rounded-lg border border-surface-700 bg-surface-800/50 py-1.5 pl-9 pr-3 text-sm text-surface-100 placeholder-surface-500 outline-none focus:border-primary-500"
          />
        </div>
        <button
          onClick={() => setPaused(!paused)}
          className={`rounded-lg p-1.5 transition-colors ${
            paused ? 'text-amber-400' : 'text-surface-400 hover:text-surface-200'
          }`}
        >
          {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
        </button>
        <button
          onClick={download}
          className="rounded-lg p-1.5 text-surface-400 hover:text-surface-200"
        >
          <Download className="h-4 w-4" />
        </button>
      </div>

      <div className="h-96 overflow-y-auto p-4 font-mono text-xs leading-relaxed">
        {filtered.length === 0 && (
          <div className="flex h-full items-center justify-center text-surface-500">
            {search ? 'No matching log lines' : 'Waiting for logs...'}
          </div>
        )}
        {filtered.map((line, i) => (
          <div key={i} className="py-0.5 text-surface-300 hover:bg-surface-800/30">
            {line}
          </div>
        ))}
        <div ref={logEndRef} />
      </div>

      <div className="flex items-center justify-between border-t border-surface-700 px-4 py-2 text-xs text-surface-500">
        <span>{filtered.length} lines</span>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={autoScroll}
            onChange={(e) => setAutoScroll(e.target.checked)}
            className="rounded border-surface-600 bg-surface-800 text-primary-500"
          />
          Auto-scroll
        </label>
      </div>
    </div>
  );
}
