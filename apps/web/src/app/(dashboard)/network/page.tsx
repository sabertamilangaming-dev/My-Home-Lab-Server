'use client';

import { motion } from 'framer-motion';
import { Wifi, ArrowDown, ArrowUp, Activity } from 'lucide-react';
import { useRealtime } from '@/hooks/use-realtime';

export default function NetworkPage() {
  const networkData = useRealtime('network:status', {});

  const interfaces = networkData?.interfaces ?? [];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-2xl font-bold text-surface-100">Network</h1>
        <p className="text-sm text-surface-400">
          Network interface status and throughput
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-3">
        <div className="glass rounded-2xl p-6">
          <div className="mb-2 flex items-center gap-2 text-primary-400">
            <Wifi className="h-5 w-5" />
          </div>
          <p className="text-3xl font-bold text-surface-100">{interfaces.length}</p>
          <p className="text-sm text-surface-400">Active Interfaces</p>
        </div>
        <div className="glass rounded-2xl p-6">
          <div className="mb-2 flex items-center gap-2 text-emerald-400">
            <ArrowDown className="h-5 w-5" />
          </div>
          <p className="text-3xl font-bold text-surface-100">
            {networkData?.totalDownload ?? '0 b/s'}
          </p>
          <p className="text-sm text-surface-400">Total Download</p>
        </div>
        <div className="glass rounded-2xl p-6">
          <div className="mb-2 flex items-center gap-2 text-amber-400">
            <ArrowUp className="h-5 w-5" />
          </div>
          <p className="text-3xl font-bold text-surface-100">
            {networkData?.totalUpload ?? '0 b/s'}
          </p>
          <p className="text-sm text-surface-400">Total Upload</p>
        </div>
      </div>

      <div className="space-y-4">
        {interfaces.map((iface: any, i: number) => (
          <div key={i} className="glass rounded-2xl p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className={`h-3 w-3 rounded-full ${
                    iface.up ? 'bg-emerald-500' : 'bg-red-500'
                  }`}
                />
                <div>
                  <h3 className="font-medium text-surface-100">{iface.name}</h3>
                  <p className="text-xs text-surface-400">
                    {iface.ipv4 ?? 'No IP'} | {iface.mac}
                  </p>
                </div>
              </div>
              <span className="text-xs text-surface-500">{iface.speed ?? 'Unknown'} Mbps</span>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-xl border border-surface-700 bg-surface-800/50 p-3">
                <div className="flex items-center gap-2 text-emerald-400">
                  <ArrowDown className="h-4 w-4" />
                  <span className="text-xs text-surface-400">Download</span>
                </div>
                <p className="mt-1 text-lg font-semibold text-surface-100">
                  {iface.download ?? '0 b/s'}
                </p>
              </div>
              <div className="rounded-xl border border-surface-700 bg-surface-800/50 p-3">
                <div className="flex items-center gap-2 text-amber-400">
                  <ArrowUp className="h-4 w-4" />
                  <span className="text-xs text-surface-400">Upload</span>
                </div>
                <p className="mt-1 text-lg font-semibold text-surface-100">
                  {iface.upload ?? '0 b/s'}
                </p>
              </div>
            </div>
            {iface.rxBytes && iface.txBytes && (
              <div className="mt-3 grid grid-cols-2 gap-4 border-t border-surface-700 pt-3 text-xs text-surface-500">
                <span>RX: {iface.rxBytes} bytes</span>
                <span>TX: {iface.txBytes} bytes</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </motion.div>
  );
}
