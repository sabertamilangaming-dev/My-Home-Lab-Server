'use client';

import { useTheme } from '@/providers/theme-provider';
import { Sun, Moon, Monitor } from 'lucide-react';

export function AppearanceSettings() {
  const { theme, setTheme } = useTheme();

  const themes = [
    { id: 'light' as const, label: 'Light', icon: Sun },
    { id: 'dark' as const, label: 'Dark', icon: Moon },
    { id: 'system' as const, label: 'System', icon: Monitor },
  ];

  return (
    <div className="space-y-5">
      <h2 className="text-lg font-semibold text-surface-100">Appearance</h2>
      <div className="grid grid-cols-3 gap-3">
        {themes.map((t) => {
          const Icon = t.icon;
          const isActive = theme === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTheme(t.id)}
              className={`flex flex-col items-center gap-3 rounded-xl border-2 p-6 transition-all ${
                isActive
                  ? 'border-primary-500 bg-primary-500/10'
                  : 'border-surface-700 bg-surface-800/50 hover:border-surface-600'
              }`}
            >
              <Icon className={`h-8 w-8 ${isActive ? 'text-primary-400' : 'text-surface-400'}`} />
              <span className={`text-sm font-medium ${isActive ? 'text-primary-400' : 'text-surface-300'}`}>
                {t.label}
              </span>
            </button>
          );
        })}
      </div>

      <div className="space-y-4 rounded-xl border border-surface-700 bg-surface-800/50 p-4">
        <p className="text-sm text-surface-300">Preview</p>
        <div className={`rounded-lg p-4 ${theme === 'dark' ? 'bg-surface-800' : 'bg-white'}`}>
          <div className={`space-y-2 ${theme === 'dark' ? 'text-surface-100' : 'text-surface-900'}`}>
            <div className="h-3 w-24 rounded bg-surface-600" />
            <div className="h-2 w-48 rounded bg-surface-600/50" />
            <div className="mt-3 flex gap-2">
              <div className="h-8 w-8 rounded bg-primary-500" />
              <div className="h-8 w-8 rounded bg-emerald-500" />
              <div className="h-8 w-8 rounded bg-amber-500" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
