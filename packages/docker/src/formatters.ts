import type { DockerPort, DockerMount, ContainerStatus } from '@homelab/types';
import { STATUS_CONFIG } from './constants.js';

export function formatPorts(ports: DockerPort[]): string {
  if (!ports.length) return '—';
  return ports
    .map((p) => `${p.hostIp}:${p.hostPort}→${p.containerPort}/${p.protocol}`)
    .join(', ');
}

export function formatMounts(mounts: DockerMount[]): string {
  if (!mounts.length) return '—';
  return mounts
    .map((m) => {
      const mode = m.mode === 'ro' ? ' (read-only)' : '';
      return `${m.source}:${m.destination}${mode}`;
    })
    .join(', ');
}

export function formatContainerStatus(status: ContainerStatus): {
  label: string;
  color: string;
  icon: string;
} {
  const cfg = STATUS_CONFIG[status];
  if (cfg) return cfg;
  return { label: status, color: 'var(--muted-foreground)', icon: 'circle' };
}

export function formatImageSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${units[i] ?? 'B'}`;
}

export function formatUptime(seconds: number): string {
  if (seconds < 0) return '—';
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  if (secs >= 0 && parts.length === 0) parts.push(`${secs}s`);
  return parts.join(' ') || '0s';
}

export function getStatusColor(status: ContainerStatus): string {
  return STATUS_CONFIG[status]?.color ?? 'var(--muted-foreground)';
}
