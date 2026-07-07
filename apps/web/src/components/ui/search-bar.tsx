'use client';

import { Search } from 'lucide-react';

interface SearchBarProps {
  onOpen: () => void;
}

export function SearchBar({ onOpen }: SearchBarProps) {
  return (
    <button
      onClick={onOpen}
      className="hidden items-center gap-2 rounded-lg border border-surface-700 bg-surface-800/50 px-3 py-2 text-sm text-surface-400 transition-colors hover:border-surface-600 hover:text-surface-300 md:flex"
    >
      <Search className="h-4 w-4" />
      <span>Search...</span>
      <kbd className="ml-10 rounded-md border border-surface-600 bg-surface-800 px-1.5 py-0.5 text-xs text-surface-500">
        ⌘K
      </kbd>
    </button>
  );
}
