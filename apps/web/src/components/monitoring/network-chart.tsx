'use client';

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

interface NetworkChartProps {
  data?: {
    networkHistory?: { time: string; download: number; upload: number }[];
  };
  timeRange: string;
}

export function NetworkChart({ data, timeRange }: NetworkChartProps) {
  const chartData = data?.networkHistory ?? [];

  return (
    <div className="h-64">
      {chartData.length === 0 ? (
        <div className="flex h-full items-center justify-center text-sm text-surface-500">
          Collecting network data...
        </div>
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="downloadGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="uploadGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="time" stroke="#64748b" fontSize={11} tickLine={false} />
            <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
            <Tooltip
              contentStyle={{
                background: 'rgba(30, 41, 59, 0.9)',
                border: '1px solid #334155',
                borderRadius: '8px',
                color: '#f8fafc',
                fontSize: '12px',
              }}
            />
            <Legend wrapperStyle={{ fontSize: '11px', color: '#94a3b8' }} />
            <Area
              type="monotone"
              dataKey="download"
              stroke="#06b6d4"
              fill="url(#downloadGradient)"
              strokeWidth={2}
              dot={false}
              name="Download"
              activeDot={{ r: 4 }}
            />
            <Area
              type="monotone"
              dataKey="upload"
              stroke="#f59e0b"
              fill="url(#uploadGradient)"
              strokeWidth={2}
              dot={false}
              name="Upload"
              activeDot={{ r: 4 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
