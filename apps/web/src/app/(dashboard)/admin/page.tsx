'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Users, Settings, Puzzle, Shield } from 'lucide-react';

type AdminTab = 'users' | 'system' | 'integrations' | 'audit';

const ADMIN_TABS: { id: AdminTab; label: string; icon: React.ElementType }[] = [
  { id: 'users', label: 'User Management', icon: Users },
  { id: 'system', label: 'System Settings', icon: Settings },
  { id: 'integrations', label: 'Integrations', icon: Puzzle },
  { id: 'audit', label: 'Audit Logs', icon: Shield },
];

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<AdminTab>('users');

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-2xl font-bold text-surface-100">Administration</h1>
        <p className="text-sm text-surface-400">Manage users, system settings, and integrations</p>
      </div>

      <div className="flex gap-1 rounded-lg border border-surface-700 bg-surface-900 p-1">
        {ADMIN_TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-primary-600 text-white'
                : 'text-surface-400 hover:text-surface-200'
            }`}
          >
            <tab.icon className="h-4 w-4" />
            {tab.label}
          </button>
        ))}
      </div>

      <div className="glass rounded-2xl p-6">
        {activeTab === 'users' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-surface-100">Users</h2>
              <button className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700">
                Invite User
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-surface-700 text-left text-surface-400">
                    <th className="pb-3 font-medium">Name</th>
                    <th className="pb-3 font-medium">Email</th>
                    <th className="pb-3 font-medium">Role</th>
                    <th className="pb-3 font-medium">Status</th>
                    <th className="pb-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { name: 'Admin User', email: 'admin@homelab.local', role: 'Admin', status: 'Active' },
                    { name: 'Operator', email: 'operator@homelab.local', role: 'Operator', status: 'Active' },
                    { name: 'Viewer', email: 'viewer@homelab.local', role: 'Viewer', status: 'Inactive' },
                  ].map((user, i) => (
                    <tr key={i} className="border-b border-surface-700/50 text-surface-200">
                      <td className="py-3">{user.name}</td>
                      <td className="py-3 text-surface-400">{user.email}</td>
                      <td className="py-3">
                        <span className="rounded-full bg-primary-500/10 px-2.5 py-0.5 text-xs text-primary-400">
                          {user.role}
                        </span>
                      </td>
                      <td className="py-3">
                        <span className={`flex items-center gap-1.5 text-xs ${
                          user.status === 'Active' ? 'text-emerald-400' : 'text-surface-500'
                        }`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${
                            user.status === 'Active' ? 'bg-emerald-400' : 'bg-surface-500'
                          }`} />
                          {user.status}
                        </span>
                      </td>
                      <td className="py-3">
                        <button className="text-primary-400 hover:text-primary-300">Edit</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'system' && (
          <div className="space-y-5">
            <h2 className="text-lg font-semibold text-surface-100">System Settings</h2>
            {[
              { label: 'Hostname', value: 'homelab-server' },
              { label: 'Timezone', value: 'UTC' },
              { label: 'Auto-update', value: 'Enabled' },
              { label: 'Monitoring Interval', value: '10 seconds' },
              { label: 'Log Retention', value: '30 days' },
            ].map((item, i) => (
              <div key={i} className="flex items-center justify-between rounded-xl border border-surface-700 bg-surface-800/50 p-4">
                <p className="text-sm text-surface-300">{item.label}</p>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-surface-400">{item.value}</span>
                  <button className="text-xs text-primary-400 hover:text-primary-300">Edit</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'integrations' && (
          <div className="space-y-5">
            <h2 className="text-lg font-semibold text-surface-100">Integrations</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                { name: 'Slack', desc: 'Send alerts to Slack channels', status: 'Connected' },
                { name: 'Discord', desc: 'Send alerts to Discord server', status: 'Disconnected' },
                { name: 'PagerDuty', desc: 'Incident management integration', status: 'Not configured' },
                { name: 'Grafana', desc: 'Embed Grafana dashboards', status: 'Connected' },
              ].map((integration, i) => (
                <div key={i} className="rounded-xl border border-surface-700 bg-surface-800/50 p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="font-medium text-surface-200">{integration.name}</h3>
                    <span className={`text-xs ${
                      integration.status === 'Connected'
                        ? 'text-emerald-400'
                        : integration.status === 'Disconnected'
                          ? 'text-red-400'
                          : 'text-surface-500'
                    }`}>
                      {integration.status}
                    </span>
                  </div>
                  <p className="text-sm text-surface-400">{integration.desc}</p>
                  <button className="mt-3 text-xs text-primary-400 hover:text-primary-300">
                    Configure
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'audit' && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-surface-100">Audit Logs</h2>
            <div className="space-y-2">
              {[
                { action: 'User login', user: 'admin@homelab.local', time: '2 minutes ago' },
                { action: 'Container started: nginx', user: 'operator@homelab.local', time: '15 minutes ago' },
                { action: 'Settings updated', user: 'admin@homelab.local', time: '1 hour ago' },
                { action: 'New user invited', user: 'admin@homelab.local', time: '3 hours ago' },
                { action: 'System backup completed', user: 'system', time: '6 hours ago' },
              ].map((entry, i) => (
                <div key={i} className="flex items-center justify-between rounded-lg border border-surface-700 bg-surface-800/30 p-3">
                  <div>
                    <p className="text-sm text-surface-200">{entry.action}</p>
                    <p className="text-xs text-surface-500">{entry.user}</p>
                  </div>
                  <span className="text-xs text-surface-500">{entry.time}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
