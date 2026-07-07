'use client';

import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { WidgetWrapper } from '@/components/widgets/widget-wrapper';
import { CPUWidget } from '@/components/widgets/cpu-widget';
import { MemoryWidget } from '@/components/widgets/memory-widget';
import { DiskWidget } from '@/components/widgets/disk-widget';
import { NetworkWidget } from '@/components/widgets/network-widget';
import { DockerWidget } from '@/components/widgets/docker-widget';
import { UptimeWidget } from '@/components/widgets/uptime-widget';
import { GPUWidget } from '@/components/widgets/gpu-widget';
import { useRealtime } from '@/hooks/use-realtime';

const WIDGET_MAP: Record<string, { component: React.ComponentType<any>; title: string }> = {
  cpu: { component: CPUWidget, title: 'CPU Usage' },
  memory: { component: MemoryWidget, title: 'Memory Usage' },
  disk: { component: DiskWidget, title: 'Disk Usage' },
  network: { component: NetworkWidget, title: 'Network Activity' },
  docker: { component: DockerWidget, title: 'Docker Containers' },
  uptime: { component: UptimeWidget, title: 'System Uptime' },
  gpu: { component: GPUWidget, title: 'GPU Status' },
};

export default function WidgetDetailPage() {
  const params = useParams();
  const router = useRouter();
  const systemData = useRealtime('system:metrics', {});

  const widgetId = params.id as string;
  const widget = WIDGET_MAP[widgetId];

  if (!widget) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <p className="text-surface-400">Widget not found</p>
        <button
          onClick={() => router.push('/dashboard')}
          className="mt-4 text-sm text-primary-400 hover:text-primary-300"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  const WidgetComponent = widget.component;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <button
        onClick={() => router.push('/dashboard')}
        className="inline-flex items-center gap-2 text-sm text-surface-400 transition-colors hover:text-surface-200"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Dashboard
      </button>
      <div className="mx-auto max-w-4xl">
        <WidgetWrapper title={widget.title} expanded>
          <WidgetComponent data={systemData} />
        </WidgetWrapper>
      </div>
    </motion.div>
  );
}
