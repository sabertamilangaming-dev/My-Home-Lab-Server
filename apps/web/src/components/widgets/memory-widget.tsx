'use client';

import { MemoryStick } from 'lucide-react';

interface MemoryWidgetProps {
  data?: {
    memory?: {
      total: number;
      used: number;
      free: number;
      available: number;
      swapTotal: number;
      swapUsed: number;
      history?: { time: string; used: number }[];
    };
  };
}

function formatBytes(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex++;
  }
  return `${value.toFixed(1)} ${units[unitIndex]}`;
}

export function MemoryWidget({ data }: MemoryWidgetProps) {
  const mem = data?.memory ?? { total: 1, used: 0, free: 0, available: 0, swapTotal: 0, swapUsed: 0 };
  const usagePercent = (mem.used / mem.total) * 100;
  const circumference = 2 * Math.PI * 40;
  const offset = circumference - (usagePercent / 100) * circumference;

  const getColor = (val: number) => {
    if (val > 80) return 'stroke-red-500';
    if (val > 60) return 'stroke-amber-500';
    return 'stroke-emerald-500';
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-center flex-1">
        <div className="relative">
          <svg width="100" height="100" className="-rotate-90">
            <circle cx="50" cy="50" r="40" fill="none" stroke="rgb(51, 65, 85)" strokeWidth="6" />
            <circle
              cx="50" cy="50" r="40"
              fill="none" stroke="currentColor" strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              className={`gauge-ring ${getColor(usagePercent)}`}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-xl font-bold text-surface-100">{usagePercent.toFixed(1)}%</span>
          </div>
        </div>
      </div>

      <div className="mt-3 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-surface-400">Used</span>
          <span className="text-surface-200 font-medium">{formatBytes(mem.used)}</span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-surface-400">Free</span>
          <span className="text-surface-200 font-medium">{formatBytes(mem.free)}</span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-surface-400">Available</span>
          <span className="text-surface-200 font-medium">{formatBytes(mem.available)}</span>
        </div>
        {mem.swapTotal > 0 && (
          <div className="flex items-center justify-between text-xs">
            <span className="text-surface-400">Swap</span>
            <span className="text-surface-200 font-medium">{formatBytes(mem.swapUsed)} / {formatBytes(mem.swapTotal)}</span>
          </div>
        )}
      </div>

      <div className="mt-3 pt-3 border-t border-surface-700/50">
        <div className="flex items-center gap-2 text-xs text-surface-500">
          <MemoryStick className="h-3 w-3" />
          Total: {formatBytes(mem.total)}
        </div>
      </div>
    </div>
  );
}
