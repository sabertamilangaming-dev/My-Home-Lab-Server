'use client';

import { useState } from 'react';
import { Shield, Key, Smartphone, CheckCircle } from 'lucide-react';

export function SecuritySettings() {
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold text-surface-100">Security Settings</h2>

      <div className="rounded-xl border border-surface-700 bg-surface-800/50 p-5">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Shield className="h-5 w-5 text-primary-400" />
            <div>
              <p className="font-medium text-surface-200">Two-Factor Authentication</p>
              <p className="text-xs text-surface-400">
                Add an extra layer of security to your account
              </p>
            </div>
          </div>
          <label className="relative inline-flex cursor-pointer items-center">
            <input
              type="checkbox"
              checked={twoFactorEnabled}
              onChange={() => setTwoFactorEnabled(!twoFactorEnabled)}
              className="peer sr-only"
            />
            <div className="h-6 w-11 rounded-full bg-surface-600 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all peer-checked:bg-primary-600 peer-checked:after:translate-x-full" />
          </label>
        </div>
        {twoFactorEnabled && (
          <div className="flex items-center gap-2 text-sm text-emerald-400">
            <CheckCircle className="h-4 w-4" />
            2FA is enabled
          </div>
        )}
      </div>

      <div className="rounded-xl border border-surface-700 bg-surface-800/50 p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Key className="h-5 w-5 text-amber-400" />
            <div>
              <p className="font-medium text-surface-200">Change Password</p>
              <p className="text-xs text-surface-400">
                Update your account password
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowPasswordForm(!showPasswordForm)}
            className="rounded-lg bg-primary-600 px-4 py-2 text-xs font-medium text-white hover:bg-primary-700"
          >
            Change
          </button>
        </div>
        {showPasswordForm && (
          <div className="mt-4 space-y-4 border-t border-surface-700 pt-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-surface-300">
                Current Password
              </label>
              <input
                type="password"
                className="w-full rounded-lg border border-surface-700 bg-surface-800/50 px-4 py-2.5 text-sm text-surface-100 outline-none focus:border-primary-500"
                placeholder="••••••••"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-surface-300">
                New Password
              </label>
              <input
                type="password"
                className="w-full rounded-lg border border-surface-700 bg-surface-800/50 px-4 py-2.5 text-sm text-surface-100 outline-none focus:border-primary-500"
                placeholder="••••••••"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-surface-300">
                Confirm New Password
              </label>
              <input
                type="password"
                className="w-full rounded-lg border border-surface-700 bg-surface-800/50 px-4 py-2.5 text-sm text-surface-100 outline-none focus:border-primary-500"
                placeholder="••••••••"
              />
            </div>
            <button className="rounded-lg bg-primary-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-primary-700">
              Update Password
            </button>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-surface-700 bg-surface-800/50 p-5">
        <div className="flex items-center gap-3">
          <Smartphone className="h-5 w-5 text-cyan-400" />
          <div>
            <p className="font-medium text-surface-200">Active Sessions</p>
            <p className="text-xs text-surface-400">
              Manage your active login sessions
            </p>
          </div>
        </div>
        <div className="mt-4 space-y-3">
          {[
            { device: 'Chrome on macOS', location: 'Home', ip: '192.168.1.100', current: true },
            { device: 'Safari on iPhone', location: 'Home', ip: '192.168.1.101', current: false },
          ].map((session, i) => (
            <div
              key={i}
              className="flex items-center justify-between rounded-lg border border-surface-700 bg-surface-800/30 p-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm text-surface-200">{session.device}</p>
                  {session.current && (
                    <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-400">
                      Current
                    </span>
                  )}
                </div>
                <p className="text-xs text-surface-500">{session.ip}</p>
              </div>
              {!session.current && (
                <button className="text-xs text-red-400 hover:text-red-300">
                  Revoke
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
