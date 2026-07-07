import type { AlertSeverity } from '@homelab/types';

export function formatCPUUsage(percent: number): string {
  return `${percent.toFixed(1)}%`;
}

export function formatMemoryValue(bytes: number): string {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${units[i] ?? 'B'}`;
}

export function formatDiskValue(bytes: number): string {
  return formatMemoryValue(bytes);
}

export function formatNetworkSpeed(bps: number): string {
  if (bps === 0) return '0 bps';
  const units = ['bps', 'Kbps', 'Mbps', 'Gbps', 'Tbps'];
  const i = Math.min(Math.floor(Math.log(bps) / Math.log(1000)), units.length - 1);
  return `${(bps / Math.pow(1000, i)).toFixed(1)} ${units[i] ?? 'bps'}`;
}

export function formatTemperature(celsius: number): string {
  return `${celsius.toFixed(1)}°C`;
}

export function getHealthColor(
  value: number,
  thresholds: { warning: number; critical: number }
): string {
  if (value >= thresholds.critical) return 'hsl(var(--destructive))';
  if (value >= thresholds.warning) return 'hsl(var(--warning))';
  return 'hsl(var(--success))';
}

const SEVERITY_COLORS: Record<AlertSeverity, string> = {
  critical: 'hsl(var(--destructive))',
  warning: 'hsl(var(--warning))',
  info: 'hsl(var(--info))',
  success: 'hsl(var(--success))',
};

export function getSeverityColor(severity: AlertSeverity): string {
  return SEVERITY_COLORS[severity] ?? 'hsl(var(--muted-foreground))';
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
