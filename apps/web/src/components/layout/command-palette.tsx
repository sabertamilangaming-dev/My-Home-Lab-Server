'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { Search, LayoutDashboard, Activity, Box, Bell, FileText, HardDrive, Wifi, Bot, Settings, Shield, Moon, Sun } from 'lucide-react';
import { useTheme } from '@/providers/theme-provider';

interface Command {
  id: string;
  label: string;
  icon: React.ElementType;
  category: string;
  action: () => void;
}

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const commands: Command[] = [
    { id: 'go-dashboard', label: 'Go to Dashboard', icon: LayoutDashboard, category: 'Navigation', action: () => router.push('/dashboard') },
    { id: 'go-monitoring', label: 'Go to Monitoring', icon: Activity, category: 'Navigation', action: () => router.push('/monitoring') },
    { id: 'go-docker', label: 'Go to Docker', icon: Box, category: 'Navigation', action: () => router.push('/docker') },
    { id: 'go-alerts', label: 'Go to Alerts', icon: Bell, category: 'Navigation', action: () => router.push('/alerts') },
    { id: 'go-logs', label: 'Go to Logs', icon: FileText, category: 'Navigation', action: () => router.push('/logs') },
    { id: 'go-storage', label: 'Go to Storage', icon: HardDrive, category: 'Navigation', action: () => router.push('/storage') },
    { id: 'go-network', label: 'Go to Network', icon: Wifi, category: 'Navigation', action: () => router.push('/network') },
    { id: 'go-ai', label: 'Go to AI Assistant', icon: Bot, category: 'Navigation', action: () => router.push('/ai') },
    { id: 'go-settings', label: 'Go to Settings', icon: Settings, category: 'Navigation', action: () => router.push('/settings') },
    { id: 'go-admin', label: 'Go to Admin', icon: Shield, category: 'Navigation', action: () => router.push('/admin') },
    { id: 'toggle-theme', label: theme === 'dark' ? 'Switch to Light Mode' : theme === 'light' ? 'Switch to Dark Mode' : 'Toggle Theme', icon: theme === 'dark' ? Sun : Moon, category: 'Actions', action: () => setTheme(theme === 'dark' ? 'light' : 'dark') },
  ];

  const filtered = query
    ? commands.filter((c) =>
        c.label.toLowerCase().includes(query.toLowerCase())
      )
    : commands;

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const executeSelected = useCallback(() => {
    if (filtered[selectedIndex]) {
      filtered[selectedIndex].action();
      onClose();
    }
  }, [filtered, selectedIndex, onClose]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        onClose();
        return;
      }
      if (!open) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => Math.min(prev + 1, filtered.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => Math.max(prev - 1, 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        executeSelected();
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, filtered, selectedIndex, executeSelected, onClose]);

  const grouped = filtered.reduce<Record<string, Command[]>>((acc, cmd) => {
    if (!acc[cmd.category]) acc[cmd.category] = [];
    acc[cmd.category].push(cmd);
    return acc;
  }, {});

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-start justify-center pt-[20vh] bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -20 }}
            transition={{ duration: 0.15 }}
            onClick={(e) => e.stopPropagation()}
            className="glass w-full max-w-lg rounded-2xl overflow-hidden"
          >
            <div className="flex items-center gap-3 border-b border-surface-700 px-4 py-3">
              <Search className="h-5 w-5 text-surface-400" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search pages, settings, and actions..."
                className="flex-1 bg-transparent text-sm text-surface-100 outline-none placeholder-surface-500"
              />
              <kbd className="hidden rounded-md border border-surface-600 bg-surface-800 px-1.5 py-0.5 text-xs text-surface-400 md:inline-block">
                ESC
              </kbd>
            </div>

            <div className="max-h-80 overflow-y-auto p-2">
              {Object.entries(grouped).map(([category, items]) => (
                <div key={category}>
                  <p className="px-3 py-2 text-xs font-semibold uppercase text-surface-500">
                    {category}
                  </p>
                  {items.map((cmd, i) => {
                    const globalIndex = filtered.indexOf(cmd);
                    const Icon = cmd.icon;
                    return (
                      <button
                        key={cmd.id}
                        onClick={() => {
                          cmd.action();
                          onClose();
                        }}
                        onMouseEnter={() => setSelectedIndex(globalIndex)}
                        className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                          selectedIndex === globalIndex
                            ? 'bg-primary-600/20 text-primary-400'
                            : 'text-surface-300 hover:bg-surface-800'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        {cmd.label}
                      </button>
                    );
                  })}
                </div>
              ))}
              {filtered.length === 0 && (
                <p className="py-8 text-center text-sm text-surface-500">
                  No results found
                </p>
              )}
            </div>

            <div className="hidden border-t border-surface-700 px-4 py-2 md:flex items-center gap-4 text-xs text-surface-500">
              <span><kbd className="rounded border border-surface-700 bg-surface-800 px-1">↑↓</kbd> Navigate</span>
              <span><kbd className="rounded border border-surface-700 bg-surface-800 px-1">↵</kbd> Open</span>
              <span><kbd className="rounded border border-surface-700 bg-surface-800 px-1">Esc</kbd> Close</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
