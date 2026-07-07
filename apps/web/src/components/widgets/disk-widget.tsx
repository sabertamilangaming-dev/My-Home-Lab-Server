'use client';

import { HardDrive } from 'lucide-react';

interface DiskWidgetProps {
  data?: {
    disks?: {
      mountpoint: string;
      total: number;
      used: number;
      free: number;
      fstype: string;
    }[];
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

export function DiskWidget({ data }: DiskWidgetProps) {
  const disks = data?.disks ?? [];

  if (disks.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-surface-500 text-sm">
        No disk data available
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {disks.slice(0, 3).map((disk, i) => {
        const percent = ((disk.used / disk.total) * 100);
        const perc = Math.min(percent, 100);
        const getColor = (val: number) => {
          if (val > 90) return 'bg-red-500';
          if (val > 70) return 'bg-amber-500';
          return 'bg-emerald-500';
        };
        return (
          <div key={i}>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="text-surface-300">{disk.mountpoint}</span>
              <span className="text-surface-400">{perc.toFixed(0)}%</span>
            </div>
            <div className="h-2 rounded-full bg-surface-700 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${getColor(perc)}`}
                style={{ width: `${perc}%` }}
              />
            </div>
            <div className="mt-1 flex justify-between text-xs text-surface-500">
              <span>{formatBytes(disk.used)} used</span>
              <span>{formatBytes(disk.total)} total</span>
            </div>
          </div>
        );
      })}
      {disks.length > 3 && (
        <p className="text-center text-xs text-surface-500">
          +{disks.length - 3} more disks
        </p>
      )}
    </div>
  );
}
