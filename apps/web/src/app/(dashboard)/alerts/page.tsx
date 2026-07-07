'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  AlertCircle,
  Info,
  CheckCircle,
  X,
  Filter,
} from 'lucide-react';
import { useRealtime } from '@/hooks/use-realtime';

type Severity = 'critical' | 'warning' | 'info' | 'all';

interface Alert {
  id: string;
  title: string;
  message: string;
  severity: Severity;
  timestamp: string;
  acknowledged: boolean;
  source: string;
}

export default function AlertsPage() {
  const [severityFilter, setSeverityFilter] = useState<Severity>('all');
  const alerts = useRealtime('alerts:list', []) as Alert[];

  const filteredAlerts = alerts.filter(
    (a) => severityFilter === 'all' || a.severity === severityFilter
  );

  const getSeverityIcon = (severity: Severity) => {
    switch (severity) {
      case 'critical':
        return <AlertCircle className="h-5 w-5 text-red-400" />;
      case 'warning':
        return <AlertTriangle className="h-5 w-5 text-amber-400" />;
      case 'info':
        return <Info className="h-5 w-5 text-blue-400" />;
    }
  };

  const getSeverityClass = (severity: Severity) => {
    switch (severity) {
      case 'critical':
        return 'border-l-red-500 bg-red-500/5';
      case 'warning':
        return 'border-l-amber-500 bg-amber-500/5';
      case 'info':
        return 'border-l-blue-500 bg-blue-500/5';
    }
  };

  const severityCounts = {
    critical: alerts.filter((a) => a.severity === 'critical' && !a.acknowledged).length,
    warning: alerts.filter((a) => a.severity === 'warning' && !a.acknowledged).length,
    info: alerts.filter((a) => a.severity === 'info' && !a.acknowledged).length,
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-2xl font-bold text-surface-100">Alerts</h1>
        <p className="text-sm text-surface-400">
          System alerts and notifications
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setSeverityFilter('all')}
          className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            severityFilter === 'all'
              ? 'bg-primary-600 text-white'
              : 'glass text-surface-400 hover:text-surface-200'
          }`}
        >
          <Filter className="h-4 w-4" />
          All
        </button>
        {(['critical', 'warning', 'info'] as Severity[]).map((sev) => {
          const activeClass = sev === 'critical'
            ? 'bg-red-600 text-white'
            : sev === 'warning'
              ? 'bg-amber-600 text-white'
              : 'bg-blue-600 text-white';
          return (
          <button
            key={sev}
            onClick={() => setSeverityFilter(sev)}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium capitalize transition-colors ${
              severityFilter === sev
                ? activeClass
                : 'glass text-surface-400 hover:text-surface-200'
            }`}
          >
            {getSeverityIcon(sev)}
            {sev}
            {severityCounts[sev] > 0 && (
              <span className="ml-1 rounded-full bg-surface-700 px-2 py-0.5 text-xs">
                {severityCounts[sev]}
              </span>
            )}
          </button>
          );
        })}
      </div>

      <div className="space-y-3">
        {filteredAlerts.length === 0 && (
          <div className="flex flex-col items-center py-12 text-surface-500">
            <CheckCircle className="mb-2 h-8 w-8 text-emerald-400" />
            <p>No alerts to display</p>
          </div>
        )}
        {filteredAlerts.map((alert) => (
          <motion.div
            key={alert.id}
            layout
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className={`glass flex items-start gap-4 rounded-xl border-l-4 p-4 ${
              alert.acknowledged ? 'opacity-50' : ''
            } ${getSeverityClass(alert.severity)}`}
          >
            {getSeverityIcon(alert.severity)}
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h3 className="font-medium text-surface-100">{alert.title}</h3>
                <span className="rounded bg-surface-700 px-2 py-0.5 text-xs text-surface-400">
                  {alert.source}
                </span>
              </div>
              <p className="mt-1 text-sm text-surface-400">{alert.message}</p>
              <p className="mt-2 text-xs text-surface-500">
                {new Date(alert.timestamp).toLocaleString()}
              </p>
            </div>
            {!alert.acknowledged && (
              <button className="rounded-lg p-2 text-surface-400 transition-colors hover:bg-surface-700 hover:text-surface-200">
                <X className="h-4 w-4" />
              </button>
            )}
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
