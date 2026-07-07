export const CPU_THRESHOLDS = {
  warning: 80,
  critical: 95,
} as const;

export const RAM_THRESHOLDS = {
  warning: 85,
  critical: 95,
} as const;

export const DISK_THRESHOLDS = {
  warning: 85,
  critical: 95,
} as const;

export const TEMPERATURE_THRESHOLDS = {
  warning: 70,
  critical: 85,
} as const;

export const GPU_THRESHOLDS = {
  temperature: {
    warning: 75,
    critical: 90,
  },
  utilization: {
    warning: 90,
    critical: 98,
  },
  memory: {
    warning: 85,
    critical: 95,
  },
} as const;
