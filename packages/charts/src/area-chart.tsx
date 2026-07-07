import * as React from 'react';
import {
  AreaChart as RechartsAreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Dot,
  type DotProps,
} from 'recharts';
import { cn } from '@homelab/ui';

interface AreaChartLine {
  dataKey: string;
  color: string;
  name: string;
}

export interface AreaChartProps {
  data: Record<string, unknown>[];
  lines: AreaChartLine[];
  xAxisKey: string;
  height?: number;
  showGrid?: boolean;
  showTooltip?: boolean;
  className?: string;
}

interface CustomDotProps extends DotProps {
  color?: string;
}

const CustomDot = ({ cx, cy, color }: CustomDotProps) => {
  if (cx === undefined || cy === undefined) return null;
  return (
    <circle
      cx={cx}
      cy={cy}
      r={4}
      fill={color ?? '#888'}
      stroke="var(--background)"
      strokeWidth={2}
      className="transition-all duration-200 hover:r-6"
    />
  );
};

interface CustomActiveDotProps extends DotProps {
  color?: string;
}

const CustomActiveDot = ({ cx, cy, color }: CustomActiveDotProps) => {
  if (cx === undefined || cy === undefined) return null;
  return (
    <g>
      <circle
        cx={cx}
        cy={cy}
        r={6}
        fill={color ?? '#888'}
        stroke="var(--background)"
        strokeWidth={2}
      />
      <circle
        cx={cx}
        cy={cy}
        r={10}
        fill={color ?? '#888'}
        fillOpacity={0.2}
        stroke="none"
      />
    </g>
  );
};

const GlassTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-border/50 bg-background/80 px-4 py-3 shadow-xl backdrop-blur-xl dark:bg-background/60">
      <p className="mb-2 text-xs font-medium text-muted-foreground">{label}</p>
      <div className="space-y-1">
        {payload.map((entry: any, idx: number) => (
          <div key={idx} className="flex items-center gap-2 text-sm">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: entry.color }}
            />
            <span className="font-medium">{entry.name}:</span>
            <span>{typeof entry.value === 'number' ? entry.value.toLocaleString() : entry.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const toId = (str: string) => str.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_]/g, '');

function AreaChart({
  data,
  lines,
  xAxisKey,
  height = 300,
  showGrid = true,
  showTooltip = true,
  className,
}: AreaChartProps) {
  const gradientId = React.useId();
  return (
    <div className={cn('w-full', className)}>
      <ResponsiveContainer width="100%" height={height}>
        <RechartsAreaChart
          data={data}
          margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
        >
          <defs>
            {lines.map((line) => (
              <linearGradient
                key={line.dataKey}
                id={`${gradientId}_${toId(line.dataKey)}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="5%" stopColor={line.color} stopOpacity={0.3} />
                <stop offset="95%" stopColor={line.color} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <XAxis
            dataKey={xAxisKey}
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 12, fill: 'var(--muted-foreground)' }}
            dy={10}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 12, fill: 'var(--muted-foreground)' }}
            dx={-10}
          />
          {showGrid && (
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--border)"
              strokeOpacity={0.4}
              vertical={false}
            />
          )}
          {showTooltip && <Tooltip content={<GlassTooltip />} cursor={{ stroke: 'var(--border)', strokeDasharray: '3 3' }} />}
          {lines.map((line) => (
            <Area
              key={line.dataKey}
              type="monotone"
              dataKey={line.dataKey}
              name={line.name}
              stroke={line.color}
              fill={`url(#${gradientId}_${toId(line.dataKey)})`}
              strokeWidth={2}
              dot={<CustomDot color={line.color} />}
              activeDot={<CustomActiveDot color={line.color} />}
              animationBegin={0}
              animationDuration={800}
              animationEasing="ease-out"
            />
          ))}
        </RechartsAreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export { AreaChart };
