'use client';

import { useState, useEffect, useCallback } from 'react';
import GridLayout from 'react-grid-layout';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, LayoutGrid } from 'lucide-react';
import { WidgetWrapper } from '@/components/widgets/widget-wrapper';
import { CPUWidget } from '@/components/widgets/cpu-widget';
import { MemoryWidget } from '@/components/widgets/memory-widget';
import { DiskWidget } from '@/components/widgets/disk-widget';
import { NetworkWidget } from '@/components/widgets/network-widget';
import { DockerWidget } from '@/components/widgets/docker-widget';
import { UptimeWidget } from '@/components/widgets/uptime-widget';
import { GPUWidget } from '@/components/widgets/gpu-widget';
import { useRealtime } from '@/hooks/use-realtime';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';

const DEFAULT_LAYOUT = [
  { i: 'cpu', x: 0, y: 0, w: 1, h: 1, minW: 1, minH: 1 },
  { i: 'memory', x: 1, y: 0, w: 1, h: 1, minW: 1, minH: 1 },
  { i: 'disk', x: 2, y: 0, w: 1, h: 1, minW: 1, minH: 1 },
  { i: 'network', x: 0, y: 1, w: 1, h: 1, minW: 1, minH: 1 },
  { i: 'docker', x: 1, y: 1, w: 1, h: 1, minW: 1, minH: 1 },
  { i: 'uptime', x: 2, y: 1, w: 1, h: 1, minW: 1, minH: 1 },
  { i: 'gpu', x: 0, y: 2, w: 1, h: 1, minW: 1, minH: 1 },
];

const WIDGET_COMPONENTS: Record<string, React.ComponentType<any>> = {
  cpu: CPUWidget,
  memory: MemoryWidget,
  disk: DiskWidget,
  network: NetworkWidget,
  docker: DockerWidget,
  uptime: UptimeWidget,
  gpu: GPUWidget,
};

interface Widget {
  id: string;
  title: string;
  type: string;
}

const AVAILABLE_WIDGETS: Widget[] = [
  { id: 'cpu', title: 'CPU Usage', type: 'cpu' },
  { id: 'memory', title: 'Memory Usage', type: 'memory' },
  { id: 'disk', title: 'Disk Usage', type: 'disk' },
  { id: 'network', title: 'Network Activity', type: 'network' },
  { id: 'docker', title: 'Docker Containers', type: 'docker' },
  { id: 'uptime', title: 'System Uptime', type: 'uptime' },
  { id: 'gpu', title: 'GPU Status', type: 'gpu' },
];

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function DashboardPage() {
  const [layout, setLayout] = useState(DEFAULT_LAYOUT);
  const [activeWidgets, setActiveWidgets] = useState<string[]>(
    DEFAULT_LAYOUT.map((l) => l.i)
  );
  const [showAddWidget, setShowAddWidget] = useState(false);
  const systemData = useRealtime('system:metrics', {});

  useEffect(() => {
    const saved = localStorage.getItem('dashboard-layout');
    const savedWidgets = localStorage.getItem('dashboard-widgets');
    if (saved) {
      try {
        setLayout(JSON.parse(saved));
      } catch {}
    }
    if (savedWidgets) {
      try {
        setActiveWidgets(JSON.parse(savedWidgets));
      } catch {}
    }
  }, []);

  const onLayoutChange = useCallback((newLayout: GridLayout.Layout[]) => {
    setLayout(newLayout);
    localStorage.setItem('dashboard-layout', JSON.stringify(newLayout));
  }, []);

  const addWidget = useCallback((widgetId: string) => {
    if (!activeWidgets.includes(widgetId)) {
      const newWidgets = [...activeWidgets, widgetId];
      setActiveWidgets(newWidgets);
      setLayout((prev) => [
        ...prev,
        { i: widgetId, x: 0, y: Infinity, w: 1, h: 1, minW: 1, minH: 1 },
      ]);
      localStorage.setItem('dashboard-widgets', JSON.stringify(newWidgets));
    }
    setShowAddWidget(false);
  }, [activeWidgets]);

  const removeWidget = useCallback((widgetId: string) => {
    const newWidgets = activeWidgets.filter((id) => id !== widgetId);
    setActiveWidgets(newWidgets);
    setLayout((prev) => prev.filter((l) => l.i !== widgetId));
    localStorage.setItem('dashboard-widgets', JSON.stringify(newWidgets));
  }, [activeWidgets]);

  const cols = { lg: 3, md: 2, sm: 1, xs: 1, xxs: 1 };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-surface-100">
            {getGreeting()}, Operator
          </h1>
          <p className="text-sm text-surface-400">
            Here&apos;s what&apos;s happening with your homelab
          </p>
        </div>
        <div className="relative">
          <button
            onClick={() => setShowAddWidget(!showAddWidget)}
            className="glass flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-surface-300 transition-colors hover:text-surface-100"
          >
            <Plus className="h-4 w-4" />
            Add Widget
          </button>
          <AnimatePresence>
            {showAddWidget && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                className="glass absolute right-0 top-full z-50 mt-2 w-56 rounded-xl py-2"
              >
                {AVAILABLE_WIDGETS.filter((w) => !activeWidgets.includes(w.id)).map(
                  (widget) => (
                    <button
                      key={widget.id}
                      onClick={() => addWidget(widget.id)}
                      className="flex w-full items-center gap-3 px-4 py-2 text-sm text-surface-300 transition-colors hover:bg-surface-700/50 hover:text-surface-100"
                    >
                      <LayoutGrid className="h-4 w-4" />
                      {widget.title}
                    </button>
                  )
                )}
                {AVAILABLE_WIDGETS.filter((w) => !activeWidgets.includes(w.id))
                  .length === 0 && (
                  <p className="px-4 py-2 text-sm text-surface-500">
                    All widgets are active
                  </p>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <GridLayout
        className="layout"
        layout={layout}
        cols={cols}
        rowHeight={300}
        width={1200}
        onLayoutChange={onLayoutChange}
        draggableHandle=".drag-handle"
        isResizable
        isDraggable
        compactType="vertical"
        margin={[16, 16]}
        containerPadding={[0, 0]}
      >
        {layout.map((item) => {
          const Widget = WIDGET_COMPONENTS[item.i];
          if (!Widget) return null;
          return (
            <div key={item.i}>
              <WidgetWrapper
                title={AVAILABLE_WIDGETS.find((w) => w.id === item.i)?.title || item.i}
                onRemove={() => removeWidget(item.i)}
              >
                <Widget data={systemData} />
              </WidgetWrapper>
            </div>
          );
        })}
      </GridLayout>
    </div>
  );
}
