'use client';

import { Activity, Cpu, MemoryStick, Wifi } from 'lucide-react';
import { useRealtime } from '@/hooks/use-realtime';

interface ContainerStatsProps {
  container: {
    id: string;
    name: string;
  };
}

export function ContainerStats({ container }: ContainerStatsProps) {
  const stats = useRealtime(`docker:stats:${container.id}`, {});

  const cpuPercent = stats?.cpu ?? 0;
  const memPercent = stats?.memory?.percent ?? 0;
  const memUsed = stats?.memory?.used ?? 0;
  const memTotal = stats?.memory?.total ?? 1;
  const netRx = stats?.network?.rx ?? 0;
  const netTx = stats?.network?.tx ?? 0;
  const blockRead = stats?.block?.read ?? 0;
  const blockWrite = stats?.block?.write ?? 0;

  const formatBytes = (bytes: number) => {
    if (!bytes) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    let i = 0;
    let val = bytes;
    while (val >= 1024 && i < units.length - 1) {
      val /= 1024;
      i++;
    }
    return `${val.toFixed(1)} ${units[i]}`;
  };

  const getColor = (val: number) => {
    if (val > 80) return 'text-red-400';
    if (val > 60) return 'text-amber-400';
    return 'text-emerald-400';
  };

  return (
    <div className="glass rounded-2xl p-6">
      <h3 className="mb-4 text-lg font-semibold text-surface-100">
        {container.name} - Stats
      </h3>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="rounded-xl border border-surface-700 bg-surface-800/50 p-4">
          <div className="mb-2 flex items-center gap-2">
            <Cpu className="h-4 w-4 text-primary-400" />
            <span className="text-sm text-surface-400">CPU Usage</span>
          </div>
          <p className={`text-2xl font-bold ${getColor(cpuPercent)}`}>
            {cpuPercent.toFixed(1)}%
          </p>
          <div className="mt-2 h-2 rounded-full bg-surface-700">
            <div
              className={`h-full rounded-full ${getColor(cpuPercent).replace('text', 'bg')}`}
              style={{ width: `${Math.min(cpuPercent, 100)}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-surface-700 bg-surface-800/50 p-4">
          <div className="mb-2 flex items-center gap-2">
            <MemoryStick className="h-4 w-4 text-emerald-400" />
            <span className="text-sm text-surface-400">Memory</span>
          </div>
          <p className={`text-2xl font-bold ${getColor(memPercent)}`}>
            {memPercent.toFixed(1)}%
          </p>
          <p className="text-xs text-surface-500">
            {formatBytes(memUsed)} / {formatBytes(memTotal)}
          </p>
          <div className="mt-2 h-2 rounded-full bg-surface-700">
            <div
              className={`h-full rounded-full ${getColor(memPercent).replace('text', 'bg')}`}
              style={{ width: `${Math.min(memPercent, 100)}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-surface-700 bg-surface-800/50 p-4">
          <div className="mb-2 flex items-center gap-2">
            <Wifi className="h-4 w-4 text-cyan-400" />
            <span className="text-sm text-surface-400">Network</span>
          </div>
          <div className="flex justify-between text-sm">
            <div>
              <span className="text-xs text-surface-500">RX</span>
              <p className="font-medium text-surface-200">{formatBytes(netRx)}</p>
            </div>
            <div>
              <span className="text-xs text-surface-500">TX</span>
              <p className="font-medium text-surface-200">{formatBytes(netTx)}</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-surface-700 bg-surface-800/50 p-4">
          <div className="mb-2 flex items-center gap-2">
            <Activity className="h-4 w-4 text-amber-400" />
            <span className="text-sm text-surface-400">Block I/O</span>
          </div>
          <div className="flex justify-between text-sm">
            <div>
              <span className="text-xs text-surface-500">Read</span>
              <p className="font-medium text-surface-200">{formatBytes(blockRead)}</p>
            </div>
            <div>
              <span className="text-xs text-surface-500">Write</span>
              <p className="font-medium text-surface-200">{formatBytes(blockWrite)}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
