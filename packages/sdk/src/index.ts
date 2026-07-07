export { ApiClient } from './client';
export type { ApiClientConfig, RequestOptions } from './client';
export { createSocketClient, getSocketClient, useSocket, useSocketEvent } from './socket';
export type { SocketClient } from './socket';
export {
  useSystemMetrics,
  useContainerStats,
  useDockerContainers,
  useDockerImages,
  useDockerVolumes,
  useDockerNetworks,
  useAlerts,
  useAlert,
  useDashboard,
  useDashboards,
  useLogs,
  useConversations,
  useConversation,
  useHealth,
  useStorageShares,
  useUsers,
  useCreateDashboard,
  useUpdateDashboard,
  useDeleteDashboard,
  useContainerAction,
  useAcknowledgeAlert,
  useCreateAlertRule,
  useSendMessage,
  useCreateConversation,
} from './queries';
export { SDKProvider, useSDK } from './context';
export type { SDKContextValue } from './context';

import { ApiClient } from './client';
import { createSocketClient } from './socket';
import type { ApiClientConfig } from './client';

export class SDK {
  public client: ApiClient;
  private socketClient: ReturnType<typeof createSocketClient>;

  constructor(config: ApiClientConfig) {
    this.client = new ApiClient(config);
    this.socketClient = createSocketClient(config.baseUrl);
  }

  get socket() {
    return this.socketClient;
  }

  setToken(token: string) {
    this.client.setToken(token);
  }

  clearToken() {
    this.client.clearToken();
  }

  disconnect() {
    this.socketClient.disconnect();
  }
}
