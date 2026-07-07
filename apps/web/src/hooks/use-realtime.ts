'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { subscribeToEvent, getSocket } from '@/lib/socket';

type SubscriptionType = 'metrics' | 'container' | 'container_stats' | 'logs' | 'alerts';

const SUBSCRIBE_EVENTS: Record<string, string> = {
  'system:metrics': 'subscribe_metrics',
  'system:cpu': 'subscribe_metrics',
  'system:memory': 'subscribe_metrics',
  'system:disk': 'subscribe_metrics',
  'system:network': 'subscribe_metrics',
  'system:gpu': 'subscribe_metrics',
  'docker:containers': 'subscribe_container',
  'docker:stats': 'subscribe_container',
  'docker:logs': 'subscribe_logs',
  'alert:created': 'subscribe_alerts',
  'alert:updated': 'subscribe_alerts',
};

const UNSUBSCRIBE_EVENTS: Record<string, string> = {
  'system:metrics': 'unsubscribe_metrics',
  'docker:containers': 'unsubscribe_container',
  'docker:logs': 'unsubscribe_logs',
  'alert:created': 'unsubscribe_alerts',
};

function getServerSubscribeEvent(event: string): string {
  return SUBSCRIBE_EVENTS[event] || 'subscribe_metrics';
}

function getServerUnsubscribeEvent(event: string): string {
  return UNSUBSCRIBE_EVENTS[event] || 'unsubscribe_metrics';
}

export function useRealtime<T>(event: string, initialValue: T): T {
  const [data, setData] = useState<T>(initialValue);
  const dataRef = useRef<T>(data);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    const socket = getSocket();

    const unsubscribe = subscribeToEvent(event, (newData: T) => {
      setData(newData);
    });

    socket.emit(getServerSubscribeEvent(event), { event });

    return () => {
      unsubscribe();
      socket.emit(getServerUnsubscribeEvent(event), { event });
    };
  }, [event]);

  return data;
}

export function useRealtimeWithHistory<T>(
  event: string,
  initialValue: T,
  maxHistory = 50
): { current: T; history: T[]; reset: () => void } {
  const [current, setCurrent] = useState<T>(initialValue);
  const [history, setHistory] = useState<T[]>([]);

  useEffect(() => {
    const socket = getSocket();

    const unsubscribe = subscribeToEvent(event, (newData: T) => {
      setCurrent(newData);
      setHistory((prev) => {
        const next = [...prev, newData];
        if (next.length > maxHistory) {
          return next.slice(next.length - maxHistory);
        }
        return next;
      });
    });

    socket.emit(getServerSubscribeEvent(event), { event });

    return () => {
      unsubscribe();
      socket.emit(getServerUnsubscribeEvent(event), { event });
    };
  }, [event, maxHistory]);

  const reset = useCallback(() => {
    setCurrent(initialValue);
    setHistory([]);
  }, [initialValue]);

  return { current, history, reset };
}

export function useContainerStats(containerId: string) {
  return useRealtimeWithHistory<Record<string, number>>(
    `docker:stats:${containerId}`,
    {},
    120
  );
}

export function useContainerLogs(containerId: string, maxLines = 100) {
  const [logs, setLogs] = useState<string[]>([]);

  useEffect(() => {
    const socket = getSocket();
    const event = `docker:logs:${containerId}`;

    const handler = (line: string) => {
      setLogs((prev) => {
        const next = [...prev, line];
        if (next.length > maxLines) {
          return next.slice(next.length - maxLines);
        }
        return next;
      });
    };

    socket.emit('subscribe_logs', { container_id: containerId });
    socket.on(event, handler);

    return () => {
      socket.off(event, handler);
      socket.emit('unsubscribe_logs', { container_id: containerId });
    };
  }, [containerId, maxLines]);

  return logs;
}
