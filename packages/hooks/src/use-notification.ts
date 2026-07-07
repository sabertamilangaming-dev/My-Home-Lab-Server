import { useCallback } from 'react';
import { useToast } from '@homelab/ui';
import type { AlertSeverity } from '@homelab/types';

const severityToVariant: Record<AlertSeverity, 'default' | 'success' | 'error' | 'warning' | 'info'> = {
  critical: 'error',
  warning: 'warning',
  info: 'info',
  success: 'success',
};

export function useNotification() {
  const { toast } = useToast();

  const notify = useCallback(
    (
      title: string,
      description?: string,
      severity: AlertSeverity = 'info',
      duration?: number
    ) => {
      toast({
        title,
        description,
        variant: severityToVariant[severity],
        duration,
      });
    },
    [toast]
  );

  const notifySuccess = useCallback(
    (title: string, description?: string, duration?: number) => {
      notify(title, description, 'success', duration);
    },
    [notify]
  );

  const notifyError = useCallback(
    (title: string, description?: string, duration?: number) => {
      notify(title, description, 'critical', duration);
    },
    [notify]
  );

  const notifyWarning = useCallback(
    (title: string, description?: string, duration?: number) => {
      notify(title, description, 'warning', duration);
    },
    [notify]
  );

  const notifyInfo = useCallback(
    (title: string, description?: string, duration?: number) => {
      notify(title, description, 'info', duration);
    },
    [notify]
  );

  return { notify, notifySuccess, notifyError, notifyWarning, notifyInfo };
}
