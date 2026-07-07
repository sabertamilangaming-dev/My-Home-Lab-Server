'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Activity, Clock, RefreshCw } from 'lucide-react';
import { CPUChart } from '@/components/monitoring/cpu-chart';
import { MemoryChart } from '@/components/monitoring/memory-chart';
import { DiskChart } from '@/components/monitoring/disk-chart';
import { NetworkChart } from '@/components/monitoring/network-chart';
import { useRealtime } from '@/hooks/use-realtime';

type TimeRange = '5m' | '15m' | '1h' | '6h' | '24h' | '7d';

const TIME_RANGES: { label: string; value: TimeRange }[] = [
  { label: '5 min', value: '5m' },
  { label: '15 min', value: '15m' },
  { label: '1 hour', value: '1h' },
  { label: '6 hours', value: '6h' },
  { label: '24 hours', value: '24h' },
  { label: '7 days', value: '7d' },
];

export default function MonitoringPage() {
  const [timeRange, setTimeRange] = useState<TimeRange>('1h');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const metrics = useRealtime('monitoring:metrics', {});

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-surface-100">Monitoring</h1>
          <p className="text-sm text-surface-400">
            Real-time system metrics and performance graphs
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex rounded-lg border border-surface-700 bg-surface-900 p-0.5">
            {TIME_RANGES.map((range) => (
              <button
                key={range.value}
                onClick={() => setTimeRange(range.value)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  timeRange === range.value
                    ? 'bg-primary-600 text-white'
                    : 'text-surface-400 hover:text-surface-200'
                }`}
              >
                {range.label}
              </button>
            ))}
          </div>
          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`glass flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${
              autoRefresh
                ? 'text-primary-400'
                : 'text-surface-400 hover:text-surface-200'
            }`}
          >
            <RefreshCw className={`h-4 w-4 ${autoRefresh ? 'animate-spin' : ''}`} />
            Auto
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="glass rounded-2xl p-6">
          <div className="mb-4 flex items-center gap-2">
            <Activity className="h-5 w-5 text-primary-400" />
            <h2 className="font-semibold text-surface-100">CPU Usage</h2>
          </div>
          <CPUChart data={metrics} timeRange={timeRange} />
        </div>

        <div className="glass rounded-2xl p-6">
          <div className="mb-4 flex items-center gap-2">
            <Activity className="h-5 w-5 text-emerald-400" />
            <h2 className="font-semibold text-surface-100">Memory Usage</h2>
          </div>
          <MemoryChart data={metrics} timeRange={timeRange} />
        </div>

        <div className="glass rounded-2xl p-6">
          <div className="mb-4 flex items-center gap-2">
            <Activity className="h-5 w-5 text-amber-400" />
            <h2 className="font-semibold text-surface-100">Disk Usage</h2>
          </div>
          <DiskChart data={metrics} timeRange={timeRange} />
        </div>

        <div className="glass rounded-2xl p-6">
          <div className="mb-4 flex items-center gap-2">
            <Activity className="h-5 w-5 text-cyan-400" />
            <h2 className="font-semibold text-surface-100">Network Throughput</h2>
          </div>
          <NetworkChart data={metrics} timeRange={timeRange} />
        </div>
      </div>

      <div className="glass rounded-2xl p-6">
        <div className="mb-4 flex items-center gap-2">
          <Clock className="h-5 w-5 text-violet-400" />
          <h2 className="font-semibold text-surface-100">Temperature Sensors</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(metrics?.temperatures ?? []).map((sensor: any, i: number) => (
            <div
              key={i}
              className="rounded-xl border border-surface-700 bg-surface-800/50 p-4"
            >
              <p className="text-sm text-surface-400">{sensor.name}</p>
              <p className="mt-1 text-2xl font-bold text-surface-100">
                {sensor.temperature}°C
              </p>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
