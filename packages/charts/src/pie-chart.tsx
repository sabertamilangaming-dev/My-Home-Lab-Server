import * as React from 'react';
import {
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { cn } from '@homelab/ui';

export interface PieSlice {
  name: string;
  value: number;
  color: string;
}

export interface PieChartProps {
  data: PieSlice[];
  height?: number;
  innerRadius?: number;
  outerRadius?: number;
  donut?: boolean;
  showLegend?: boolean;
  showTooltip?: boolean;
  centerLabel?: string;
  centerSubLabel?: string;
  className?: string;
}

const GlassTooltip = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null;
  const entry = payload[0];
  if (!entry) return null;
  return (
    <div className="rounded-xl border border-border/50 bg-background/80 px-4 py-3 shadow-xl backdrop-blur-xl dark:bg-background/60">
      <div className="flex items-center gap-2 text-sm">
        <span
          className="h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: entry.payload?.color ?? entry.color }}
        />
        <span className="font-medium">{entry.name}:</span>
        <span>{typeof entry.value === 'number' ? entry.value.toLocaleString() : entry.value}</span>
      </div>
    </div>
  );
};

interface CenterLabelProps {
  cx: number;
  cy: number;
  label?: string;
  subLabel?: string;
}

const CenterLabel = ({ cx, cy, label, subLabel }: CenterLabelProps) => {
  if (!label && !subLabel) return null;
  return (
    <g>
      {label && (
        <text
          x={cx}
          y={subLabel ? cy - 8 : cy + 4}
          textAnchor="middle"
          dominantBaseline="central"
          className="fill-foreground"
          style={{ fontSize: 24, fontWeight: 700 }}
        >
          {label}
        </text>
      )}
      {subLabel && (
        <text
          x={cx}
          y={label ? cy + 18 : cy + 4}
          textAnchor="middle"
          dominantBaseline="central"
          className="fill-muted-foreground"
          style={{ fontSize: 12 }}
        >
          {subLabel}
        </text>
      )}
    </g>
  );
};

function PieChart({
  data,
  height = 300,
  innerRadius,
  outerRadius = 120,
  donut = false,
  showLegend = true,
  showTooltip = true,
  centerLabel,
  centerSubLabel,
  className,
}: PieChartProps) {
  const ir = innerRadius ?? (donut ? outerRadius * 0.6 : 0);
  const total = data.reduce((sum, d) => sum + d.value, 0);

  return (
    <div className={cn('w-full', className)}>
      <ResponsiveContainer width="100%" height={height}>
        <RechartsPieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={ir}
            outerRadius={outerRadius}
            dataKey="value"
            nameKey="name"
            animationBegin={0}
            animationDuration={800}
            animationEasing="ease-out"
          >
            {data.map((slice) => (
              <Cell key={slice.name} fill={slice.color} />
            ))}
            {donut && (
              <CenterLabel
                cx={0}
                cy={0}
                label={centerLabel ?? (total ? total.toLocaleString() : undefined)}
                subLabel={centerSubLabel}
              />
            )}
          </Pie>
          {showTooltip && <Tooltip content={<GlassTooltip />} />}
          {showLegend && (
            <Legend
              verticalAlign="bottom"
              iconType="circle"
              formatter={(value: string) => (
                <span className="text-xs text-muted-foreground">{value}</span>
              )}
            />
          )}
        </RechartsPieChart>
      </ResponsiveContainer>
    </div>
  );
}

export { PieChart };
