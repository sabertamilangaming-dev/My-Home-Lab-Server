import * as React from 'react';
import {
  LineChart as RechartsLineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { cn } from '@homelab/ui';

export interface LineConfig {
  dataKey: string;
  color: string;
  name: string;
  dashed?: boolean;
}

export interface LineChartProps {
  data: Record<string, unknown>[];
  lines: LineConfig[];
  xAxisKey: string;
  height?: number;
  showGrid?: boolean;
  showTooltip?: boolean;
  showLegend?: boolean;
  className?: string;
}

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

interface LegendPayloadItem {
  color?: string;
  value?: string;
  id?: string;
  type?: string;
  payload?: { dashed?: boolean; strokeDasharray?: string };
}

const InteractiveLegend = ({ payload }: { payload?: LegendPayloadItem[] }) => {
  const [hidden, setHidden] = React.useState<Set<string>>(new Set());
  if (!payload) return null;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-3 px-2">
      {payload.map((entry) => {
        if (!entry.value) return null;
        const isHidden = hidden.has(entry.value);
        return (
          <button
            key={entry.value}
            onClick={() => {
              setHidden((prev) => {
                const next = new Set(prev);
                if (next.has(entry.value!)) next.delete(entry.value!);
                else next.add(entry.value!);
                return next;
              });
            }}
            className="flex items-center gap-1.5 text-xs transition-opacity hover:opacity-80"
            style={{ opacity: isHidden ? 0.4 : 1 }}
          >
            <span
              className="h-2 w-4 rounded-sm"
              style={{
                backgroundColor: entry.color,
                ...(entry.payload?.dashed ? { backgroundImage: `repeating-linear-gradient(90deg, ${entry.color} 0, ${entry.color} 4px, transparent 4px, transparent 8px)` } : {}),
              }}
            />
            <span className="font-medium text-muted-foreground">{entry.value}</span>
          </button>
        );
      })}
    </div>
  );
};

function LineChart({
  data,
  lines,
  xAxisKey,
  height = 300,
  showGrid = true,
  showTooltip = true,
  showLegend = true,
  className,
}: LineChartProps) {
  return (
    <div className={cn('w-full', className)}>
      <ResponsiveContainer width="100%" height={height}>
        <RechartsLineChart
          data={data}
          margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
        >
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
          {showLegend && <Legend content={<InteractiveLegend />} />}
          {lines.map((line) => (
            <Line
              key={line.dataKey}
              type="monotone"
              dataKey={line.dataKey}
              name={line.name}
              stroke={line.color}
              strokeWidth={2}
              strokeDasharray={line.dashed ? '5 5' : undefined}
              dot={{ r: 3, fill: line.color, stroke: 'var(--background)', strokeWidth: 2 }}
              activeDot={{ r: 5, fill: line.color, stroke: 'var(--background)', strokeWidth: 2 }}
              animationBegin={0}
              animationDuration={800}
              animationEasing="ease-out"
            />
          ))}
        </RechartsLineChart>
      </ResponsiveContainer>
    </div>
  );
}

export { LineChart };
