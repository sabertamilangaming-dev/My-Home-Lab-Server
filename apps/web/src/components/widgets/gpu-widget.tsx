'use client';

import { Cpu, Thermometer, MemoryStick } from 'lucide-react';

interface GPUWidgetProps {
  data?: {
    gpu?: {
      utilization: number;
      memoryUsed: number;
      memoryTotal: number;
      temperature: number;
      processes: { name: string; memory: number }[];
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

export function GPUWidget({ data }: GPUWidgetProps) {
  const gpu = data?.gpu;

  if (!gpu) {
    return (
      <div className="flex h-full items-center justify-center text-surface-500 text-sm">
        No GPU detected
      </div>
    );
  }

  const circumference = 2 * Math.PI * 40;
  const offset = circumference - (gpu.utilization / 100) * circumference;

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
              className="gauge-ring stroke-violet-500"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-xl font-bold text-surface-100">{gpu.utilization.toFixed(0)}%</span>
          </div>
        </div>
      </div>

      <div className="mt-3 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-1 text-surface-400">
            <MemoryStick className="h-3 w-3" />
            Memory
          </div>
          <span className="text-surface-200">
            {formatBytes(gpu.memoryUsed)} / {formatBytes(gpu.memoryTotal)}
          </span>
        </div>
        <div className="h-1.5 rounded-full bg-surface-700 overflow-hidden">
          <div
            className="h-full rounded-full bg-violet-500 transition-all duration-300"
            style={{ width: `${(gpu.memoryUsed / gpu.memoryTotal) * 100}%` }}
          />
        </div>
        <div className="flex items-center gap-1 text-xs text-surface-400">
          <Thermometer className="h-3 w-3" />
          {gpu.temperature}°C
        </div>
      </div>

      {gpu.processes.length > 0 && (
        <div className="mt-3 border-t border-surface-700/50 pt-3">
          <p className="mb-1.5 text-xs font-medium text-surface-400">Processes</p>
          {gpu.processes.slice(0, 3).map((proc, i) => (
            <div key={i} className="flex items-center justify-between text-xs text-surface-300">
              <span className="truncate">{proc.name}</span>
              <span className="text-surface-400">{formatBytes(proc.memory)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
