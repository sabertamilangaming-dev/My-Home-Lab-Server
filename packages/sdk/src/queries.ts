import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSDK } from './context';

function useApiClient() {
  const sdk = useSDK();
  return sdk.client;
}

// --- Queries ---

export function useSystemMetrics() {
  const client = useApiClient();
  return useQuery({
    queryKey: ['systemMetrics'],
    queryFn: () => client.getSystemMetrics(),
    refetchInterval: 5000,
  });
}

export function useContainerStats(id: string) {
  const client = useApiClient();
  return useQuery({
    queryKey: ['containerStats', id],
    queryFn: () => client.getContainerStats(id),
    refetchInterval: 3000,
    enabled: !!id,
  });
}

export function useDockerContainers(filters?: Record<string, string>) {
  const client = useApiClient();
  return useQuery({
    queryKey: ['dockerContainers', filters],
    queryFn: () => client.listContainers(filters),
    refetchInterval: 10000,
  });
}

export function useDockerImages() {
  const client = useApiClient();
  return useQuery({
    queryKey: ['dockerImages'],
    queryFn: () => client.listImages(),
    refetchInterval: 30000,
  });
}

export function useDockerVolumes() {
  const client = useApiClient();
  return useQuery({
    queryKey: ['dockerVolumes'],
    queryFn: () => client.listVolumes(),
  });
}

export function useDockerNetworks() {
  const client = useApiClient();
  return useQuery({
    queryKey: ['dockerNetworks'],
    queryFn: () => client.listNetworks(),
  });
}

export function useAlerts(filters?: { status?: string; severity?: string; limit?: number; offset?: number }) {
  const client = useApiClient();
  return useQuery({
    queryKey: ['alerts', filters],
    queryFn: () => client.listAlerts(filters),
  });
}

export function useAlert(id: string) {
  const client = useApiClient();
  return useQuery({
    queryKey: ['alert', id],
    queryFn: () => client.getAlert(id),
    enabled: !!id,
  });
}

export function useDashboard(id: string) {
  const client = useApiClient();
  return useQuery({
    queryKey: ['dashboard', id],
    queryFn: () => client.getDashboard(id),
    enabled: !!id,
  });
}

export function useDashboards() {
  const client = useApiClient();
  return useQuery({
    queryKey: ['dashboards'],
    queryFn: () => client.listDashboards(),
  });
}

export function useLogs(queryParams?: { query?: string; limit?: number; offset?: number }) {
  const client = useApiClient();
  return useQuery({
    queryKey: ['logs', queryParams],
    queryFn: () => client.queryLogs(queryParams),
  });
}

export function useConversations() {
  const client = useApiClient();
  return useQuery({
    queryKey: ['conversations'],
    queryFn: () => client.listConversations(),
  });
}

export function useConversation(id: string) {
  const client = useApiClient();
  return useQuery({
    queryKey: ['conversation', id],
    queryFn: () => client.getConversation(id),
    enabled: !!id,
  });
}

export function useHealth() {
  const client = useApiClient();
  return useQuery({
    queryKey: ['health'],
    queryFn: () => client.checkHealth(),
    refetchInterval: 30000,
  });
}

export function useStorageShares() {
  const client = useApiClient();
  return useQuery({
    queryKey: ['storageShares'],
    queryFn: () => client.listShares(),
  });
}

export function useUsers(filters?: { role?: string; limit?: number; offset?: number }) {
  const client = useApiClient();
  return useQuery({
    queryKey: ['users', filters],
    queryFn: () => client.listUsers(filters),
  });
}

// --- Mutations ---

export function useCreateDashboard() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => client.createDashboard(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboards'] });
    },
  });
}

export function useUpdateDashboard() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Record<string, unknown> }) =>
      client.updateDashboard(id, data),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['dashboards'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard', variables.id] });
    },
  });
}

export function useDeleteDashboard() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => client.deleteDashboard(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboards'] });
    },
  });
}

export function useContainerAction() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'start' | 'stop' | 'restart' | 'pause' | 'unpause' }) =>
      client.containerAction(id, action),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dockerContainers'] });
    },
  });
}

export function useAcknowledgeAlert() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => client.acknowledgeAlert(id),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: ['alerts'] });
      queryClient.invalidateQueries({ queryKey: ['alert', id] });
    },
  });
}

export function useCreateAlertRule() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => client.createAlertRule(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alertRules'] });
    },
  });
}

export function useSendMessage() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ conversationId, content }: { conversationId: string; content: string }) =>
      client.sendMessage(conversationId, { content }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['conversation', variables.conversationId] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
}

export function useCreateConversation() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { title: string; model?: string }) => client.createConversation(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
}
