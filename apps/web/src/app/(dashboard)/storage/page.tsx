'use client';

import { motion } from 'framer-motion';
import { HardDrive, Database, FolderOpen } from 'lucide-react';
import { useRealtime } from '@/hooks/use-realtime';
import { formatBytes } from '@/lib/utils';

export default function StoragePage() {
  const storageData = useRealtime('storage:status', {});

  const disks = storageData?.disks ?? [];
  const totalSpace = disks.reduce((acc: number, d: any) => acc + d.total, 0);
  const usedSpace = disks.reduce((acc: number, d: any) => acc + d.used, 0);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-2xl font-bold text-surface-100">Storage</h1>
        <p className="text-sm text-surface-400">Disk usage and storage management</p>
      </div>

      <div className="grid gap-6 sm:grid-cols-3">
        <div className="glass rounded-2xl p-6">
          <div className="mb-2 flex items-center gap-2 text-primary-400">
            <HardDrive className="h-5 w-5" />
          </div>
          <p className="text-3xl font-bold text-surface-100">{formatBytes(totalSpace)}</p>
          <p className="text-sm text-surface-400">Total Storage</p>
        </div>
        <div className="glass rounded-2xl p-6">
          <div className="mb-2 flex items-center gap-2 text-amber-400">
            <Database className="h-5 w-5" />
          </div>
          <p className="text-3xl font-bold text-surface-100">{formatBytes(usedSpace)}</p>
          <p className="text-sm text-surface-400">Used Space</p>
        </div>
        <div className="glass rounded-2xl p-6">
          <div className="mb-2 flex items-center gap-2 text-emerald-400">
            <FolderOpen className="h-5 w-5" />
          </div>
          <p className="text-3xl font-bold text-surface-100">
            {formatBytes(totalSpace - usedSpace)}
          </p>
          <p className="text-sm text-surface-400">Free Space</p>
        </div>
      </div>

      <div className="space-y-4">
        {disks.map((disk: any, i: number) => {
          const percent = ((disk.used / disk.total) * 100).toFixed(1);
          return (
            <div key={i} className="glass rounded-2xl p-6">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h3 className="font-medium text-surface-100">{disk.mountpoint}</h3>
                  <p className="text-sm text-surface-400">{disk.fstype} - {disk.device}</p>
                </div>
                <span className={`text-sm font-medium ${
                  Number(percent) > 90
                    ? 'text-red-400'
                    : Number(percent) > 70
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                }`}>
                  {percent}%
                </span>
              </div>
              <div className="mb-2 h-2 overflow-hidden rounded-full bg-surface-700">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    Number(percent) > 90
                      ? 'bg-red-500'
                      : Number(percent) > 70
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                  }`}
                  style={{ width: `${percent}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-surface-500">
                <span>{formatBytes(disk.used)} used</span>
                <span>{formatBytes(disk.total)} total</span>
              </div>
              {disk.readSpeed && (
                <div className="mt-3 grid grid-cols-2 gap-4 border-t border-surface-700 pt-3">
                  <div>
                    <p className="text-xs text-surface-500">Read Speed</p>
                    <p className="text-sm font-medium text-surface-200">{disk.readSpeed}</p>
                  </div>
                  <div>
                    <p className="text-xs text-surface-500">Write Speed</p>
                    <p className="text-sm font-medium text-surface-200">{disk.writeSpeed}</p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}
