'use client';

import { Cpu, Thermometer, Gauge } from 'lucide-react';

interface CPUWidgetProps {
  data?: {
    cpu?: {
      usage: number;
      cores: { id: number; usage: number }[];
      frequency: string;
      temperature: number;
    };
  };
}

export function CPUWidget({ data }: CPUWidgetProps) {
  const cpu = data?.cpu ?? { usage: 0, cores: [], frequency: 'N/A', temperature: 0 };
  const usagePercent = Math.round(cpu.usage * 100) / 100;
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
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="none"
              stroke="rgb(51, 65, 85)"
              strokeWidth="6"
            />
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="none"
              stroke="currentColor"
              strokeWidth="6"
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
        {cpu.cores.slice(0, 4).map((core: any) => (
          <div key={core.id} className="flex items-center gap-2">
            <span className="w-8 text-xs text-surface-500">Core {core.id}</span>
            <div className="flex-1 h-1.5 rounded-full bg-surface-700 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${getColor(core.usage)}`}
                style={{ width: `${core.usage}%` }}
              />
            </div>
            <span className="w-10 text-right text-xs text-surface-400">{core.usage.toFixed(0)}%</span>
          </div>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-surface-700/50 pt-3 text-xs text-surface-400">
        <div className="flex items-center gap-1">
          <Gauge className="h-3 w-3" />
          {cpu.frequency}
        </div>
        <div className="flex items-center gap-1">
          <Thermometer className="h-3 w-3" />
          {cpu.temperature}°C
        </div>
      </div>
    </div>
  );
}
