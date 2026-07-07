'use client';

import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Search, Download, Pause, Play, Filter, ChevronDown } from 'lucide-react';
import { useRealtime } from '@/hooks/use-realtime';

type LogLevel = 'all' | 'error' | 'warn' | 'info' | 'debug';

interface LogEntry {
  timestamp: string;
  level: string;
  source: string;
  message: string;
}

const LEVEL_COLORS: Record<string, string> = {
  error: 'text-red-400',
  warn: 'text-amber-400',
  info: 'text-emerald-400',
  debug: 'text-blue-400',
};

const LEVEL_BG: Record<string, string> = {
  error: 'bg-red-500/10',
  warn: 'bg-amber-500/10',
  info: 'bg-emerald-500/10',
  debug: 'bg-blue-500/10',
};

export default function LogsPage() {
  const [levelFilter, setLevelFilter] = useState<LogLevel>('all');
  const [search, setSearch] = useState('');
  const [autoScroll, setAutoScroll] = useState(true);
  const [paused, setPaused] = useState(false);
  const logEndRef = useRef<HTMLDivElement>(null);
  const logs = useRealtime('logs:stream', []) as LogEntry[];

  const filteredLogs = logs.filter((log) => {
    const matchesLevel = levelFilter === 'all' || log.level === levelFilter;
    const matchesSearch =
      !search ||
      log.message.toLowerCase().includes(search.toLowerCase()) ||
      log.source.toLowerCase().includes(search.toLowerCase());
    return matchesLevel && matchesSearch;
  });

  useEffect(() => {
    if (autoScroll && logEndRef.current) {
      logEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [filteredLogs.length, autoScroll]);

  const downloadLogs = () => {
    const content = filteredLogs
      .map((l) => `[${l.timestamp}] [${l.level.toUpperCase()}] [${l.source}] ${l.message}`)
      .join('\n');
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `homelab-logs-${new Date().toISOString()}.log`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const levels: LogLevel[] = ['all', 'error', 'warn', 'info', 'debug'];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex h-full flex-col space-y-4"
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-surface-100">Logs</h1>
          <p className="text-sm text-surface-400">
            Real-time system log viewer
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPaused(!paused)}
            className={`glass flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${
              paused ? 'text-amber-400' : 'text-surface-400 hover:text-surface-200'
            }`}
          >
            {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            {paused ? 'Resume' : 'Pause'}
          </button>
          <button
            onClick={downloadLogs}
            className="glass flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-surface-400 transition-colors hover:text-surface-200"
          >
            <Download className="h-4 w-4" />
            Export
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search logs..."
            className="w-full rounded-lg border border-surface-700 bg-surface-800/50 py-2 pl-10 pr-4 text-sm text-surface-100 placeholder-surface-500 outline-none focus:border-primary-500"
          />
        </div>
        <div className="flex gap-1 rounded-lg border border-surface-700 bg-surface-900 p-0.5">
          {levels.map((level) => (
            <button
              key={level}
              onClick={() => setLevelFilter(level)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                levelFilter === level
                  ? 'bg-primary-600 text-white'
                  : 'text-surface-400 hover:text-surface-200'
              }`}
            >
              {level === 'all' ? 'All' : level}
            </button>
          ))}
        </div>
      </div>

      <div className="glass flex-1 overflow-hidden rounded-2xl">
        <div className="h-full overflow-y-auto p-4 font-mono text-xs leading-relaxed">
          {filteredLogs.length === 0 && (
            <div className="flex h-full items-center justify-center text-surface-500">
              {search || levelFilter !== 'all'
                ? 'No logs match your filters.'
                : 'Waiting for log entries...'}
            </div>
          )}
          {filteredLogs.map((log, i) => (
            <div
              key={i}
              className={`flex gap-3 rounded px-2 py-1 hover:bg-surface-800/50 ${
                LEVEL_BG[log.level] || ''
              }`}
            >
              <span className="shrink-0 text-surface-500">
                {log.timestamp}
              </span>
              <span className={`shrink-0 font-semibold uppercase ${LEVEL_COLORS[log.level] || 'text-surface-400'}`}>
                {log.level}
              </span>
              <span className="shrink-0 text-primary-400">{log.source}</span>
              <span className="text-surface-300">{log.message}</span>
            </div>
          ))}
          <div ref={logEndRef} />
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-surface-500">
        <span>{filteredLogs.length} log entries</span>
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
    </motion.div>
  );
}
