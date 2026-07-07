'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { GripVertical, X, Maximize2, Minimize2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface WidgetWrapperProps {
  title: string;
  children: React.ReactNode;
  onRemove?: () => void;
  expanded?: boolean;
  className?: string;
  loading?: boolean;
  error?: string | null;
}

export function WidgetWrapper({
  title,
  children,
  onRemove,
  expanded = false,
  className,
  loading = false,
  error = null,
}: WidgetWrapperProps) {
  const [isExpanded, setIsExpanded] = useState(expanded);

  if (error) {
    return (
      <div className={cn('glass rounded-2xl p-6', className)}>
        <div className="flex h-full items-center justify-center">
          <p className="text-sm text-red-400">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2 }}
      className={cn(
        'glass group relative flex flex-col rounded-2xl overflow-hidden',
        className
      )}
    >
      <div className="flex items-center justify-between border-b border-surface-700/50 px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="drag-handle cursor-grab active:cursor-grabbing text-surface-500 opacity-0 group-hover:opacity-100 transition-opacity">
            <GripVertical className="h-4 w-4" />
          </div>
          <h3 className="text-sm font-medium text-surface-200">{title}</h3>
        </div>
        <div className="flex items-center gap-1">
          {onRemove && (
            <button
              onClick={onRemove}
              className="rounded-lg p-1.5 text-surface-500 opacity-0 transition-all hover:bg-surface-700 hover:text-surface-200 group-hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
      <div className="flex-1 p-4">
        {loading ? (
          <div className="flex h-full items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-500 border-t-transparent" />
          </div>
        ) : (
          children
        )}
      </div>
    </motion.div>
  );
}
