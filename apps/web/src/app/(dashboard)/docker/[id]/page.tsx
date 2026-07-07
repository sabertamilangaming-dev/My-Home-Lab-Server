'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Play,
  Square,
  RotateCcw,
  Activity,
  Terminal,
  FileText,
} from 'lucide-react';
import { ContainerStats } from '@/components/docker/container-stats';
import { ContainerLogs } from '@/components/docker/container-logs';
import { ContainerTerminal } from '@/components/docker/container-terminal';
import { useRealtime } from '@/hooks/use-realtime';

type Tab = 'stats' | 'logs' | 'terminal';

export default function ContainerDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>('stats');
  const dockerData = useRealtime('docker:status', {});

  const containerId = params.id as string;
  const container = (dockerData?.containers ?? []).find(
    (c: any) => c.id === containerId || c.name === containerId
  );

  if (!container) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <p className="text-surface-400">Container not found</p>
        <button
          onClick={() => router.push('/docker')}
          className="mt-4 text-sm text-primary-400 hover:text-primary-300"
        >
          Back to Containers
        </button>
      </div>
    );
  }

  const tabs = [
    { id: 'stats' as Tab, label: 'Stats', icon: Activity },
    { id: 'logs' as Tab, label: 'Logs', icon: FileText },
    { id: 'terminal' as Tab, label: 'Terminal', icon: Terminal },
  ];

  const statusColor =
    container.status === 'running'
      ? 'text-emerald-400'
      : container.status === 'stopped'
        ? 'text-red-400'
        : 'text-amber-400';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.push('/docker')}
            className="text-surface-400 transition-colors hover:text-surface-200"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-surface-100">{container.name}</h1>
              <span className={`flex items-center gap-1.5 text-sm ${statusColor}`}>
                <span className={`h-2 w-2 rounded-full ${statusColor.replace('text', 'bg')}`} />
                {container.status}
              </span>
            </div>
            <p className="text-sm text-surface-400">{container.image}</p>
          </div>
        </div>
        <div className="flex gap-2">
          {container.status === 'stopped' && (
            <button className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700">
              <Play className="h-4 w-4" /> Start
            </button>
          )}
          {container.status === 'running' && (
            <>
              <button className="flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700">
                <RotateCcw className="h-4 w-4" /> Restart
              </button>
              <button className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700">
                <Square className="h-4 w-4" /> Stop
              </button>
            </>
          )}
        </div>
      </div>

      <div className="flex gap-1 rounded-lg border border-surface-700 bg-surface-900 p-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-primary-600 text-white'
                : 'text-surface-400 hover:text-surface-200'
            }`}
          >
            <tab.icon className="h-4 w-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'stats' && <ContainerStats container={container} />}
      {activeTab === 'logs' && <ContainerLogs containerId={container.id} />}
      {activeTab === 'terminal' && <ContainerTerminal containerId={container.id} />}
    </motion.div>
  );
}
