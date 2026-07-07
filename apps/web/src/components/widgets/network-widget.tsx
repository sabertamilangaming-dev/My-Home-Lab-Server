'use client';

import { ArrowDown, ArrowUp } from 'lucide-react';

interface NetworkWidgetProps {
  data?: {
    network?: {
      download: string;
      upload: string;
      interfaces?: { name: string; download: string; upload: string }[];
    };
  };
}

export function NetworkWidget({ data }: NetworkWidgetProps) {
  const net = data?.network ?? { download: '0 b/s', upload: '0 b/s', interfaces: [] };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-surface-700 bg-surface-800/50 p-3">
          <div className="flex items-center gap-2 text-emerald-400">
            <ArrowDown className="h-4 w-4" />
            <span className="text-xs text-surface-400">Download</span>
          </div>
          <p className="mt-1 text-lg font-semibold text-surface-100">{net.download}</p>
        </div>
        <div className="rounded-xl border border-surface-700 bg-surface-800/50 p-3">
          <div className="flex items-center gap-2 text-amber-400">
            <ArrowUp className="h-4 w-4" />
            <span className="text-xs text-surface-400">Upload</span>
          </div>
          <p className="mt-1 text-lg font-semibold text-surface-100">{net.upload}</p>
        </div>
      </div>

      <div className="space-y-2">
        {(net.interfaces ?? []).slice(0, 3).map((iface, i) => (
          <div key={i} className="flex items-center justify-between text-xs">
            <span className="text-surface-400">{iface.name}</span>
            <div className="flex items-center gap-3">
              <span className="text-emerald-400">↓ {iface.download}</span>
              <span className="text-amber-400">↑ {iface.upload}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
