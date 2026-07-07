import * as React from 'react';
import { cn } from '@homelab/ui';
import { Skeleton } from '@homelab/ui';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@homelab/ui';
import { Button } from '@homelab/ui';
import { Maximize2, Minimize2, Download } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Interval } from '@homelab/types';

const INTERVAL_OPTIONS: { value: Interval; label: string }[] = [
  { value: 'realtime' as Interval, label: 'Real-time' },
  { value: '5m' as Interval, label: 'Last 5 min' },
  { value: '15m' as Interval, label: 'Last 15 min' },
  { value: '1h' as Interval, label: 'Last hour' },
  { value: '6h' as Interval, label: 'Last 6 hours' },
  { value: '24h' as Interval, label: 'Last 24 hours' },
  { value: '7d' as Interval, label: 'Last 7 days' },
  { value: '30d' as Interval, label: 'Last 30 days' },
  { value: '1y' as Interval, label: 'Last year' },
];

export interface ChartContainerProps {
  title: string;
  description?: string;
  loading?: boolean;
  error?: string | null;
  empty?: boolean;
  emptyMessage?: string;
  children: React.ReactNode;
  period?: Interval;
  onPeriodChange?: (period: Interval) => void;
  showPeriodSelector?: boolean;
  showFullscreen?: boolean;
  showExport?: boolean;
  className?: string;
  chartRef?: React.RefObject<HTMLDivElement>;
}

function ChartContainer({
  title,
  description,
  loading = false,
  error = null,
  empty = false,
  emptyMessage = 'No data available',
  children,
  period,
  onPeriodChange,
  showPeriodSelector = true,
  showFullscreen = true,
  showExport = true,
  className,
  chartRef,
}: ChartContainerProps) {
  const [fullscreen, setFullscreen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);

  const handleExport = React.useCallback(() => {
    const el = chartRef?.current ?? containerRef.current;
    if (!el) return;
    const canvas = el.querySelector('svg');
    if (!canvas) return;
    const svgData = new XMLSerializer().serializeToString(canvas);
    const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${title.replace(/\s+/g, '_').toLowerCase()}.svg`;
    link.click();
    URL.revokeObjectURL(url);
  }, [title, chartRef]);

  const content = (
    <div className="relative">
      <AnimatePresence mode="wait">
        {loading && (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-10 flex items-center justify-center"
          >
            <div className="w-full space-y-4 p-4">
              <Skeleton className="h-4 w-2/5" />
              <Skeleton className="h-[200px] w-full rounded-lg" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence mode="wait">
        {error && !loading && (
          <motion.div
            key="error"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center py-12 text-center"
          >
            <div className="mb-3 rounded-full bg-destructive/10 p-3">
              <svg className="h-6 w-6 text-destructive" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="text-sm font-medium text-destructive">{error}</p>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence mode="wait">
        {empty && !loading && !error && (
          <motion.div
            key="empty"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center py-12 text-center"
          >
            <div className="mb-3 rounded-full bg-muted p-3">
              <svg className="h-6 w-6 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <p className="text-sm text-muted-foreground">{emptyMessage}</p>
          </motion.div>
        )}
      </AnimatePresence>
      <div className={cn(loading || error || empty ? 'invisible' : 'visible')}>
        {children}
      </div>
    </div>
  );

  return (
    <>
      <div
        ref={containerRef}
        className={cn(
          'rounded-xl border border-border/50 bg-card p-4 shadow-sm transition-all',
          fullscreen && 'fixed inset-4 z-50 overflow-auto',
          className
        )}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-semibold text-foreground">{title}</h3>
            {description && (
              <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {showPeriodSelector && period && onPeriodChange && (
              <Select value={period} onValueChange={(v) => onPeriodChange(v as Interval)}>
                <SelectTrigger className="h-8 w-[130px] text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {INTERVAL_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value} className="text-xs">
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {showExport && (
              <Button variant="ghost" size="icon-sm" onClick={handleExport} title="Export as SVG">
                <Download className="h-4 w-4" />
              </Button>
            )}
            {showFullscreen && (
              <Button variant="ghost" size="icon-sm" onClick={() => setFullscreen(!fullscreen)} title={fullscreen ? 'Exit fullscreen' : 'Fullscreen'}>
                {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              </Button>
            )}
          </div>
        </div>
        {content}
      </div>
      {fullscreen && (
        <div className="fixed inset-0 z-40 bg-background/60 backdrop-blur-sm" onClick={() => setFullscreen(false)} />
      )}
    </>
  );
}

export { ChartContainer };
