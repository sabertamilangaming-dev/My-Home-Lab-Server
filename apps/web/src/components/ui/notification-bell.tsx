'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, X } from 'lucide-react';
import { useRealtime } from '@/hooks/use-realtime';

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const alerts = useRealtime('alerts:unread', []);

  const unreadCount = Array.isArray(alerts) ? alerts.length : 0;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative rounded-lg p-2 text-surface-400 transition-colors hover:bg-surface-800 hover:text-surface-200"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="glass absolute right-0 top-full z-50 mt-2 w-80 rounded-2xl overflow-hidden"
            >
              <div className="border-b border-surface-700 px-4 py-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-surface-200">Notifications</h3>
                  <span className="text-xs text-surface-500">{unreadCount} unread</span>
                </div>
              </div>
              <div className="max-h-72 overflow-y-auto">
                {unreadCount === 0 ? (
                  <div className="p-6 text-center text-sm text-surface-500">
                    No new notifications
                  </div>
                ) : (
                  Array.from({ length: unreadCount }).map((_, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-3 border-b border-surface-700/50 px-4 py-3 hover:bg-surface-800/50"
                    >
                      <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary-500" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-surface-200 truncate">
                          {Array.isArray(alerts) && alerts[i]?.title ?? `Alert ${i + 1}`}
                        </p>
                        <p className="text-xs text-surface-500">Just now</p>
                      </div>
                      <button className="shrink-0 text-surface-500 hover:text-surface-300">
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
