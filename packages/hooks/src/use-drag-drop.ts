import { useState, useCallback } from 'react';
import type { WidgetPosition } from '@homelab/types';

export interface DragDropState {
  isDragging: boolean;
  currentLayout: WidgetPosition[];
}

export interface DragDropHandlers {
  onDragStart: () => void;
  onDragStop: (layout: WidgetPosition[]) => void;
  onLayoutChange: (layout: WidgetPosition[]) => void;
  onResizeStart: () => void;
  onResizeStop: (layout: WidgetPosition[]) => void;
}

export interface UseDragDropOptions {
  initialLayout: WidgetPosition[];
  onLayoutSave?: (layout: WidgetPosition[]) => void | Promise<void>;
  rowHeight?: number;
  cols?: number;
}

export function useDragDrop({
  initialLayout,
  onLayoutSave,
}: UseDragDropOptions) {
  const [layout, setLayout] = useState<WidgetPosition[]>(initialLayout);
  const [isDragging, setIsDragging] = useState(false);

  const onDragStart = useCallback(() => {
    setIsDragging(true);
  }, []);

  const onDragStop = useCallback(
    (newLayout: WidgetPosition[]) => {
      setIsDragging(false);
      setLayout(newLayout);
      onLayoutSave?.(newLayout);
    },
    [onLayoutSave]
  );

  const onLayoutChange = useCallback((newLayout: WidgetPosition[]) => {
    setLayout(newLayout);
  }, []);

  const onResizeStart = useCallback(() => {
    setIsDragging(true);
  }, []);

  const onResizeStop = useCallback(
    (newLayout: WidgetPosition[]) => {
      setIsDragging(false);
      setLayout(newLayout);
      onLayoutSave?.(newLayout);
    },
    [onLayoutSave]
  );

  const resetLayout = useCallback(() => {
    setLayout(initialLayout);
    onLayoutSave?.(initialLayout);
  }, [initialLayout, onLayoutSave]);

  const handlers: DragDropHandlers = {
    onDragStart,
    onDragStop,
    onLayoutChange,
    onResizeStart,
    onResizeStop,
  };

  const state: DragDropState = {
    isDragging,
    currentLayout: layout,
  };

  return { layout, setLayout, state, handlers, resetLayout };
}
