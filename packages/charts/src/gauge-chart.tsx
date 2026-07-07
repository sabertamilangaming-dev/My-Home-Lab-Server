import * as React from 'react';
import { cn } from '@homelab/ui';
import { motion } from 'framer-motion';

export interface GaugeChartProps {
  value: number;
  min?: number;
  max?: number;
  thresholds?: {
    warning: number;
    critical: number;
  };
  label?: string;
  size?: number;
  strokeWidth?: number;
  className?: string;
}

const DEFAULT_THRESHOLDS = { warning: 70, critical: 90 };

function getThresholdColor(value: number, thresholds: { warning: number; critical: number }): string {
  if (value >= thresholds.critical) return 'hsl(var(--destructive))';
  if (value >= thresholds.warning) return 'hsl(var(--warning))';
  return 'hsl(var(--success))';
}

function GaugeChart({
  value,
  min = 0,
  max = 100,
  thresholds = DEFAULT_THRESHOLDS,
  label,
  size = 200,
  strokeWidth = 16,
  className,
}: GaugeChartProps) {
  const clampedValue = Math.max(min, Math.min(max, value));
  const percentage = max !== min ? ((clampedValue - min) / (max - min)) * 100 : 0;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const arcLength = circumference * 0.75;
  const rotationOffset = circumference * 0.125;
  const offset = arcLength - (percentage / 100) * arcLength;
  const color = getThresholdColor(percentage, thresholds);

  const center = size / 2;

  return (
    <div className={cn('relative inline-flex flex-col items-center justify-center', className)}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="hsl(var(--border))"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${arcLength} ${circumference - arcLength}`}
          strokeDashoffset={rotationOffset}
        />
        <motion.circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${arcLength} ${circumference - arcLength}`}
          strokeDashoffset={rotationOffset + offset}
          initial={{ strokeDashoffset: rotationOffset + arcLength }}
          animate={{ strokeDashoffset: rotationOffset + offset }}
          transition={{ duration: 1.2, ease: 'ease-out' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          className="text-3xl font-bold tabular-nums text-foreground"
          key={Math.round(clampedValue)}
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, ease: 'ease-out' }}
        >
          {Math.round(clampedValue)}
        </motion.span>
        {label && (
          <span className="mt-1 text-xs font-medium text-muted-foreground">
            {label}
          </span>
        )}
      </div>
    </div>
  );
}

export { GaugeChart };
