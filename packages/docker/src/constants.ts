import type { ContainerStatus } from '@homelab/types';

export const CONTAINER_STATUS_ORDER: ContainerStatus[] = [
  'running',
  'restarting',
  'paused',
  'created',
  'stopped',
  'exited',
  'removing',
  'dead',
];

export interface StatusConfig {
  label: string;
  color: string;
  icon: string;
}

export const STATUS_CONFIG: Record<ContainerStatus, StatusConfig> = {
  running: { label: 'Running', color: 'hsl(var(--success))', icon: 'play-circle' },
  stopped: { label: 'Stopped', color: 'hsl(var(--muted-foreground))', icon: 'square' },
  paused: { label: 'Paused', color: 'hsl(var(--warning))', icon: 'pause-circle' },
  restarting: { label: 'Restarting', color: 'hsl(var(--warning))', icon: 'refresh-cw' },
  exited: { label: 'Exited', color: 'hsl(var(--destructive))', icon: 'x-circle' },
  created: { label: 'Created', color: 'hsl(var(--info))', icon: 'plus-circle' },
  removing: { label: 'Removing', color: 'hsl(var(--destructive))', icon: 'trash-2' },
  dead: { label: 'Dead', color: 'hsl(var(--destructive))', icon: 'skull' },
};

export const DEFAULT_MEMORY_LIMITS = {
  NO_LIMIT: 0,
  MINIMUM: 4 * 1024 * 1024,
  SMALL: 256 * 1024 * 1024,
  MEDIUM: 512 * 1024 * 1024,
  LARGE: 1024 * 1024 * 1024,
  EXTRA_LARGE: 2 * 1024 * 1024 * 1024,
} as const;

export const DOCKER_EVENT_TYPES = [
  'attach',
  'commit',
  'connect',
  'copy',
  'create',
  'destroy',
  'detach',
  'die',
  'disconnect',
  'exec_create',
  'exec_detach',
  'exec_start',
  'export',
  'health_status',
  'kill',
  'load',
  'mount',
  'oom',
  'pause',
  'pull',
  'push',
  'reload',
  'rename',
  'resize',
  'restart',
  'save',
  'start',
  'stop',
  'top',
  'unmount',
  'unpause',
  'update',
] as const;

export const PORT_PROTOCOLS = ['tcp', 'udp', 'sctp'] as const;
