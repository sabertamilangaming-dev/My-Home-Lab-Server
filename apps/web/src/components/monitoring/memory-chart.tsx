'use client';

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface MemoryChartProps {
  data?: {
    memoryHistory?: { time: string; used: number; total: number }[];
  };
  timeRange: string;
}

export function MemoryChart({ data, timeRange }: MemoryChartProps) {
  const chartData = (data?.memoryHistory ?? []).map((d) => ({
    ...d,
    percent: (d.used / d.total) * 100,
  }));

  return (
    <div className="h-64">
      {chartData.length === 0 ? (
        <div className="flex h-full items-center justify-center text-sm text-surface-500">
          Collecting memory data...
        </div>
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="memGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="time" stroke="#64748b" fontSize={11} tickLine={false} />
            <YAxis stroke="#64748b" fontSize={11} tickLine={false} unit="%" domain={[0, 100]} />
            <Tooltip
              contentStyle={{
                background: 'rgba(30, 41, 59, 0.9)',
                border: '1px solid #334155',
                borderRadius: '8px',
                color: '#f8fafc',
                fontSize: '12px',
              }}
            />
            <Area
              type="monotone"
              dataKey="percent"
              stroke="#10b981"
              fill="url(#memGradient)"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, fill: '#10b981' }}
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
