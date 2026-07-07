'use client';

import { usePathname } from 'next/navigation';
import { Menu } from 'lucide-react';
import { UserNav } from '@/components/ui/user-nav';
import { NotificationBell } from '@/components/ui/notification-bell';
import { SearchBar } from '@/components/ui/search-bar';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { cn } from '@/lib/utils';

interface NavbarProps {
  onMenuClick: () => void;
  onCommandPaletteOpen: () => void;
}

const BREADCRUMB_MAP: Record<string, string> = {
  dashboard: 'Dashboard',
  monitoring: 'Monitoring',
  docker: 'Docker',
  alerts: 'Alerts',
  logs: 'Logs',
  storage: 'Storage',
  network: 'Network',
  ai: 'AI Assistant',
  settings: 'Settings',
  admin: 'Administration',
};

export function Navbar({ onMenuClick, onCommandPaletteOpen }: NavbarProps) {
  const pathname = usePathname();
  const segments = pathname.split('/').filter(Boolean);

  return (
    <header className="flex h-16 items-center justify-between border-b border-surface-800 bg-surface-950/80 px-4 backdrop-blur-xl lg:px-6">
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="text-surface-400 hover:text-surface-200 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <nav className="hidden items-center gap-2 text-sm md:flex">
          {segments.map((segment, i) => {
            const isLast = i === segments.length - 1;
            const label = BREADCRUMB_MAP[segment] || segment.charAt(0).toUpperCase() + segment.slice(1);
            return (
              <span key={segment} className="flex items-center gap-2">
                {i > 0 && <span className="text-surface-600">/</span>}
                <span className={cn(isLast ? 'text-surface-200 font-medium' : 'text-surface-500')}>
                  {label}
                </span>
              </span>
            );
          })}
        </nav>
      </div>

      <div className="flex items-center gap-3">
        <SearchBar onOpen={onCommandPaletteOpen} />
        <ThemeToggle />
        <NotificationBell />
        <UserNav />
      </div>
    </header>
  );
}
