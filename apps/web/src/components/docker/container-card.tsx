'use client';

import Link from 'next/link';
import { Play, Square, RotateCcw, ExternalLink } from 'lucide-react';

interface Container {
  id: string;
  name: string;
  image: string;
  status: string;
  ports: string;
  created: string;
}

interface ContainerCardProps {
  container: Container;
}

export function ContainerCard({ container }: ContainerCardProps) {
  const statusColor =
    container.status === 'running'
      ? 'border-l-emerald-500'
      : container.status === 'stopped' || container.status === 'exited'
        ? 'border-l-red-500'
        : 'border-l-amber-500';

  const statusDotColor =
    container.status === 'running'
      ? 'bg-emerald-500'
      : container.status === 'stopped' || container.status === 'exited'
        ? 'bg-red-500'
        : 'bg-amber-500';

  return (
    <div className={`glass rounded-xl border-l-4 ${statusColor} p-4 transition-all hover:bg-surface-800/50`}>
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <Link
            href={`/docker/${container.name || container.id}`}
            className="font-medium text-surface-100 hover:text-primary-400 transition-colors"
          >
            {container.name}
          </Link>
          <p className="mt-0.5 text-xs text-surface-500 truncate">{container.image}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`flex items-center gap-1.5 text-xs ${
            container.status === 'running' ? 'text-emerald-400' : 'text-surface-500'
          }`}>
            <span className={`h-1.5 w-1.5 rounded-full ${statusDotColor}`} />
            {container.status}
          </span>
        </div>
      </div>

      {container.ports && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {container.ports.split(',').map((port, i) => (
            <span key={i} className="rounded-md bg-surface-700/50 px-2 py-0.5 text-xs text-surface-400">
              {port.trim()}
            </span>
          ))}
        </div>
      )}

      <div className="mt-3 flex items-center gap-2 border-t border-surface-700/50 pt-3">
        {container.status === 'running' ? (
          <>
            <button className="flex items-center gap-1 rounded-lg bg-amber-600/20 px-2.5 py-1.5 text-xs text-amber-400 hover:bg-amber-600/30">
              <RotateCcw className="h-3 w-3" /> Restart
            </button>
            <button className="flex items-center gap-1 rounded-lg bg-red-600/20 px-2.5 py-1.5 text-xs text-red-400 hover:bg-red-600/30">
              <Square className="h-3 w-3" /> Stop
            </button>
          </>
        ) : (
          <button className="flex items-center gap-1 rounded-lg bg-emerald-600/20 px-2.5 py-1.5 text-xs text-emerald-400 hover:bg-emerald-600/30">
            <Play className="h-3 w-3" /> Start
          </button>
        )}
        <Link
          href={`/docker/${container.name || container.id}`}
          className="ml-auto flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-primary-400 hover:bg-primary-600/20"
        >
          Details <ExternalLink className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}
