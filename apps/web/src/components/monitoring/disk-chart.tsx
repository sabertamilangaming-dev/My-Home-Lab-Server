'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';

interface DiskChartProps {
  data?: {
    disks?: { mountpoint: string; used: number; total: number }[];
  };
  timeRange: string;
}

export function DiskChart({ data, timeRange }: DiskChartProps) {
  const chartData = (data?.disks ?? []).map((d) => ({
    name: d.mountpoint,
    used: Math.round((d.used / d.total) * 100 * 10) / 10,
  }));

  const COLORS = ['#f59e0b', '#10b981', '#6366f1', '#ec4899', '#14b8a6'];

  return (
    <div className="h-64">
      {chartData.length === 0 ? (
        <div className="flex h-full items-center justify-center text-sm text-surface-500">
          No disk data available
        </div>
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
            <XAxis type="number" domain={[0, 100]} stroke="#64748b" fontSize={11} tickLine={false} unit="%" />
            <YAxis dataKey="name" type="category" stroke="#64748b" fontSize={11} tickLine={false} width={60} />
            <Tooltip
              contentStyle={{
                background: 'rgba(30, 41, 59, 0.9)',
                border: '1px solid #334155',
                borderRadius: '8px',
                color: '#f8fafc',
                fontSize: '12px',
              }}
              formatter={(value: number) => [`${value}%`, 'Usage']}
            />
            <Bar dataKey="used" radius={[0, 4, 4, 0]} barSize={20}>
              {chartData.map((_, index) => (
                <Cell key={index} fill={COLORS[index % COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
