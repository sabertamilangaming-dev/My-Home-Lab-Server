'use client';

import { Clock, Power, RefreshCw } from 'lucide-react';

interface UptimeWidgetProps {
  data?: {
    system?: {
      uptime: number;
      lastRestart: string;
      services?: { name: string; status: string }[];
    };
  };
}

function formatUptime(seconds: number): string {
  if (!seconds) return 'N/A';
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  parts.push(`${minutes}m`);
  return parts.join(' ');
}

export function UptimeWidget({ data }: UptimeWidgetProps) {
  const sys = data?.system ?? { uptime: 0, lastRestart: 'N/A', services: [] };
  const services = sys.services ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 rounded-xl border border-surface-700 bg-surface-800/50 p-3">
        <Clock className="h-8 w-8 text-primary-400" />
        <div>
          <p className="text-2xl font-bold text-surface-100">{formatUptime(sys.uptime)}</p>
          <p className="text-xs text-surface-400">System Uptime</p>
        </div>
      </div>

      <div className="flex items-center gap-2 text-xs text-surface-500">
        <Power className="h-3 w-3" />
        Last restart: {sys.lastRestart}
      </div>

      <div className="space-y-1.5">
        <p className="text-xs font-medium text-surface-400">Services</p>
        {services.slice(0, 4).map((svc: any, i: number) => (
          <div key={i} className="flex items-center justify-between text-xs">
            <span className="text-surface-300">{svc.name}</span>
            <span className={`flex items-center gap-1 ${
              svc.status === 'running' ? 'text-emerald-400' : 'text-red-400'
            }`}>
              <span className={`h-1.5 w-1.5 rounded-full ${
                svc.status === 'running' ? 'bg-emerald-400' : 'bg-red-400'
              }`} />
              {svc.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
