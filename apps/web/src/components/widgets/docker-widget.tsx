'use client';

import { Box, Play, Square } from 'lucide-react';

interface DockerWidgetProps {
  data?: {
    docker?: {
      containers: { status: string }[];
    };
  };
}

export function DockerWidget({ data }: DockerWidgetProps) {
  const containers = data?.docker?.containers ?? [];
  const running = containers.filter((c) => c.status === 'running').length;
  const stopped = containers.filter((c) => c.status === 'stopped' || c.status === 'exited').length;
  const paused = containers.filter((c) => c.status === 'paused').length;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-surface-700 bg-surface-800/50 p-3 text-center">
          <p className="text-2xl font-bold text-emerald-400">{running}</p>
          <p className="text-xs text-surface-400">Running</p>
        </div>
        <div className="rounded-xl border border-surface-700 bg-surface-800/50 p-3 text-center">
          <p className="text-2xl font-bold text-surface-400">{stopped}</p>
          <p className="text-xs text-surface-400">Stopped</p>
        </div>
        <div className="rounded-xl border border-surface-700 bg-surface-800/50 p-3 text-center">
          <p className="text-2xl font-bold text-amber-400">{paused}</p>
          <p className="text-xs text-surface-400">Paused</p>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between rounded-lg border border-surface-700 bg-surface-800/30 p-2 text-xs">
          <div className="flex items-center gap-2">
            <Box className="h-3 w-3 text-primary-400" />
            <span className="text-surface-300">Total containers</span>
          </div>
          <span className="font-medium text-surface-200">{containers.length}</span>
        </div>
      </div>
    </div>
  );
}
