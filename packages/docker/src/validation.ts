import { z } from 'zod';

export const containerActionSchema = z.object({
  containerId: z.string().min(1, 'Container ID is required'),
  action: z.enum(['start', 'stop', 'restart', 'pause', 'unpause', 'kill', 'remove']),
});

export const containerExecSchema = z.object({
  containerId: z.string().min(1, 'Container ID is required'),
  command: z.array(z.string()).min(1, 'At least one command argument is required'),
  interactive: z.boolean().default(false),
  tty: z.boolean().default(false),
});

export const containerUpdateSchema = z.object({
  image: z.string().optional(),
  restartPolicy: z.enum(['no', 'always', 'on-failure', 'unless-stopped']).optional(),
  env: z.array(z.string()).optional(),
  labels: z.record(z.string()).optional(),
  limits: z
    .object({
      cpus: z.number().min(0).max(100),
      memory: z.number().min(0),
      memoryReservation: z.number().min(0),
    })
    .optional(),
});

export const portMappingSchema = z.object({
  hostPort: z.number().int().min(1).max(65535),
  containerPort: z.number().int().min(1).max(65535),
  protocol: z.enum(['tcp', 'udp', 'sctp']).default('tcp'),
  hostIp: z.string().default('0.0.0.0'),
});

export const volumeMountSchema = z.object({
  source: z.string().min(1, 'Source path is required'),
  destination: z.string().min(1, 'Destination path is required'),
  mode: z.enum(['rw', 'ro']).default('rw'),
  type: z.enum(['bind', 'volume', 'tmpfs']).default('bind'),
});

export const imageFilterSchema = z.object({
  repository: z.string().optional(),
  tag: z.string().optional(),
  before: z.string().optional(),
  since: z.string().optional(),
  dangling: z.boolean().optional(),
  labels: z.record(z.string()).optional(),
});

export const containerFilterSchema = z.object({
  status: z.enum(['running', 'stopped', 'paused', 'restarting', 'exited', 'created', 'removing', 'dead']).optional(),
  name: z.string().optional(),
  image: z.string().optional(),
  network: z.string().optional(),
  page: z.number().int().positive().optional(),
  pageSize: z.number().int().positive().optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
});
