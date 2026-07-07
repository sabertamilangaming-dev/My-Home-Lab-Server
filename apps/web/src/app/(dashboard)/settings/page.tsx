'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  User,
  Palette,
  Bell,
  Shield,
  Key,
} from 'lucide-react';
import { AppearanceSettings } from '@/components/ui/appearance-settings';
import { SecuritySettings } from '@/components/ui/security-settings';

type SettingsTab = 'profile' | 'appearance' | 'notifications' | 'security' | 'api-keys';

const SETTINGS_TABS: { id: SettingsTab; label: string; icon: React.ElementType }[] = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'security', label: 'Security', icon: Shield },
  { id: 'api-keys', label: 'API Keys', icon: Key },
];

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-2xl font-bold text-surface-100">Settings</h1>
        <p className="text-sm text-surface-400">
          Manage your account and application preferences
        </p>
      </div>

      <div className="flex gap-6">
        <div className="w-56 shrink-0 space-y-1">
          {SETTINGS_TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex w-full items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-primary-600 text-white'
                  : 'text-surface-400 hover:bg-surface-800 hover:text-surface-200'
              }`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex-1">
          <div className="glass rounded-2xl p-6">
            {activeTab === 'profile' && (
              <div className="space-y-5">
                <h2 className="text-lg font-semibold text-surface-100">Profile Settings</h2>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-surface-300">
                    Display Name
                  </label>
                  <input
                    type="text"
                    defaultValue="Operator"
                    className="w-full rounded-lg border border-surface-700 bg-surface-800/50 px-4 py-2.5 text-sm text-surface-100 outline-none focus:border-primary-500"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-surface-300">
                    Email
                  </label>
                  <input
                    type="email"
                    defaultValue="operator@homelab.local"
                    className="w-full rounded-lg border border-surface-700 bg-surface-800/50 px-4 py-2.5 text-sm text-surface-100 outline-none focus:border-primary-500"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-surface-300">
                    Bio
                  </label>
                  <textarea
                    rows={3}
                    className="w-full rounded-lg border border-surface-700 bg-surface-800/50 px-4 py-2.5 text-sm text-surface-100 outline-none focus:border-primary-500"
                    placeholder="Tell us about yourself..."
                  />
                </div>
                <button className="rounded-lg bg-primary-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-primary-700">
                  Save Changes
                </button>
              </div>
            )}
            {activeTab === 'appearance' && <AppearanceSettings />}
            {activeTab === 'notifications' && (
              <div className="space-y-5">
                <h2 className="text-lg font-semibold text-surface-100">Notification Preferences</h2>
                {[
                  { label: 'System Alerts', desc: 'Critical system alerts and warnings' },
                  { label: 'Docker Events', desc: 'Container start, stop, and crash events' },
                  { label: 'Updates Available', desc: 'When system updates are available' },
                  { label: 'Backup Status', desc: 'Backup completion and failure notifications' },
                  { label: 'Weekly Report', desc: 'Weekly system health summary' },
                ].map((item, i) => (
                  <div key={i} className="flex items-center justify-between rounded-xl border border-surface-700 bg-surface-800/50 p-4">
                    <div>
                      <p className="text-sm font-medium text-surface-200">{item.label}</p>
                      <p className="text-xs text-surface-400">{item.desc}</p>
                    </div>
                    <label className="relative inline-flex cursor-pointer items-center">
                      <input type="checkbox" defaultChecked className="peer sr-only" />
                      <div className="h-6 w-11 rounded-full bg-surface-600 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all peer-checked:bg-primary-600 peer-checked:after:translate-x-full" />
                    </label>
                  </div>
                ))}
              </div>
            )}
            {activeTab === 'security' && <SecuritySettings />}
            {activeTab === 'api-keys' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-surface-100">API Keys</h2>
                  <button className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700">
                    Generate Key
                  </button>
                </div>
                <div className="rounded-xl border border-surface-700 bg-surface-800/50 p-8 text-center text-surface-500">
                  <Key className="mx-auto mb-2 h-8 w-8 text-surface-600" />
                  <p className="text-sm">No API keys generated yet</p>
                  <p className="text-xs text-surface-600">
                    API keys allow external services to interact with HomelabOS
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
