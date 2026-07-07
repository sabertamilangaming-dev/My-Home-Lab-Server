'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, RefreshCw, Box, Layers, Network } from 'lucide-react';
import { ContainerCard } from '@/components/docker/container-card';
import { useRealtime } from '@/hooks/use-realtime';

type Tab = 'containers' | 'images' | 'volumes' | 'networks';

export default function DockerPage() {
  const [tab, setTab] = useState<Tab>('containers');
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const dockerData = useRealtime('docker:status', {});

  const containers = dockerData?.containers ?? [];
  const images = dockerData?.images ?? [];
  const volumes = dockerData?.volumes ?? [];
  const networks = dockerData?.networks ?? [];

  const filteredContainers = containers.filter((c: any) => {
    const matchesSearch = c.name.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = filterStatus === 'all' || c.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const tabs = [
    { id: 'containers' as Tab, label: 'Containers', icon: Box, count: containers.length },
    { id: 'images' as Tab, label: 'Images', icon: Layers, count: images.length },
    { id: 'volumes' as Tab, label: 'Volumes', icon: Layers, count: volumes.length },
    { id: 'networks' as Tab, label: 'Networks', icon: Network, count: networks.length },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-surface-100">Docker</h1>
          <p className="text-sm text-surface-400">
            Manage containers, images, volumes, and networks
          </p>
        </div>
        <button className="glass flex items-center gap-2 rounded-lg px-4 py-2 text-sm text-surface-300 transition-colors hover:text-surface-100">
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      <div className="flex gap-1 rounded-lg border border-surface-700 bg-surface-900 p-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
              tab === t.id
                ? 'bg-primary-600 text-white'
                : 'text-surface-400 hover:text-surface-200'
            }`}
          >
            <t.icon className="h-4 w-4" />
            {t.label}
            <span className="ml-1 rounded-full bg-surface-700 px-2 py-0.5 text-xs">
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {tab === 'containers' && (
        <div className="space-y-4">
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search containers..."
                className="w-full rounded-lg border border-surface-700 bg-surface-800/50 py-2.5 pl-10 pr-4 text-sm text-surface-100 placeholder-surface-500 outline-none focus:border-primary-500"
              />
            </div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="rounded-lg border border-surface-700 bg-surface-800/50 px-3 py-2.5 text-sm text-surface-300 outline-none focus:border-primary-500"
            >
              <option value="all">All Status</option>
              <option value="running">Running</option>
              <option value="stopped">Stopped</option>
              <option value="exited">Exited</option>
              <option value="paused">Paused</option>
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredContainers.map((container: any) => (
              <ContainerCard key={container.id} container={container} />
            ))}
          </div>

          {filteredContainers.length === 0 && (
            <div className="py-12 text-center text-surface-500">
              {search ? 'No containers match your search.' : 'No containers found.'}
            </div>
          )}
        </div>
      )}

      {tab === 'images' && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {images.map((image: any, i: number) => (
            <div key={i} className="glass rounded-xl p-4">
              <p className="font-medium text-surface-100">{image.name}</p>
              <p className="text-sm text-surface-400">{image.tag}</p>
              <p className="mt-2 text-xs text-surface-500">{image.size}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'volumes' && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {volumes.map((volume: any, i: number) => (
            <div key={i} className="glass rounded-xl p-4">
              <p className="font-medium text-surface-100">{volume.name}</p>
              <p className="text-sm text-surface-400">{volume.mountpoint}</p>
              <p className="mt-2 text-xs text-surface-500">{volume.size}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'networks' && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {networks.map((network: any, i: number) => (
            <div key={i} className="glass rounded-xl p-4">
              <p className="font-medium text-surface-100">{network.name}</p>
              <p className="text-sm text-surface-400">{network.driver}</p>
              <p className="mt-2 text-xs text-surface-500">{network.subnet}</p>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
