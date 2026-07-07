'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Activity,
  Box,
  Bell,
  FileText,
  HardDrive,
  Wifi,
  Bot,
  Settings,
  Shield,
  ChevronDown,
  X,
  Server,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  children?: { label: string; href: string }[];
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Monitoring', href: '/monitoring', icon: Activity },
  {
    label: 'Docker',
    href: '/docker',
    icon: Box,
  },
  { label: 'Alerts', href: '/alerts', icon: Bell },
  { label: 'Logs', href: '/logs', icon: FileText },
  { label: 'Storage', href: '/storage', icon: HardDrive },
  { label: 'Network', href: '/network', icon: Wifi },
  { label: 'AI Assistant', href: '/ai', icon: Bot },
  { label: 'Settings', href: '/settings', icon: Settings },
  { label: 'Admin', href: '/admin', icon: Shield },
];

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === '/dashboard') return pathname === '/dashboard';
    return pathname.startsWith(href);
  };

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.5 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black lg:hidden"
          />
        )}
      </AnimatePresence>

      <motion.aside
        initial={{ x: -280 }}
        animate={{ x: open ? 0 : -280 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="fixed left-0 top-0 z-50 flex h-full w-64 flex-col border-r border-surface-800 bg-surface-950 lg:translate-x-0 lg:static lg:z-auto"
      >
        <div className="flex h-16 items-center justify-between border-b border-surface-800 px-6">
          <Link href="/dashboard" className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-600">
              <Server className="h-4 w-4 text-white" />
            </div>
            <span className="text-lg font-bold text-surface-100">HomelabOS</span>
          </Link>
          <button onClick={onClose} className="text-surface-400 hover:text-surface-200 lg:hidden">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-4">
          <div className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                    active
                      ? 'bg-primary-600/20 text-primary-400'
                      : 'text-surface-400 hover:bg-surface-800 hover:text-surface-200'
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>

        <div className="border-t border-surface-800 p-4">
          <div className="flex items-center gap-3 rounded-lg px-3 py-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-600 text-sm font-medium text-white">
              O
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-surface-200 truncate">Operator</p>
              <p className="text-xs text-surface-500 truncate">operator@homelab.local</p>
            </div>
          </div>
        </div>
      </motion.aside>
    </>
  );
}
