export interface ApiClientConfig {
  baseUrl: string;
  token?: string;
  refreshToken?: string;
  onTokenRefresh?: (token: string) => void;
}

export interface RequestOptions {
  headers?: Record<string, string>;
  params?: Record<string, string | number | boolean | undefined>;
  signal?: AbortSignal;
}

interface ApiError {
  status: number;
  message: string;
  code?: string;
  details?: Record<string, unknown>;
}

export class ApiClient {
  private baseUrl: string;
  private token: string | null;
  private refreshToken: string | null;
  private onTokenRefresh?: (token: string) => void;
  private refreshPromise: Promise<void> | null = null;

  constructor(config: ApiClientConfig) {
    this.baseUrl = config.baseUrl.replace(/\/+$/, '');
    this.token = config.token ?? null;
    this.refreshToken = config.refreshToken ?? null;
    this.onTokenRefresh = config.onTokenRefresh;
  }

  setToken(token: string) {
    this.token = token;
  }

  getToken(): string | null {
    return this.token;
  }

  clearToken() {
    this.token = null;
    this.refreshToken = null;
  }

  setRefreshToken(token: string) {
    this.refreshToken = token;
  }

  private async refreshAccessToken(): Promise<void> {
    if (!this.refreshToken) {
      throw new AuthError('No refresh token available');
    }

    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = (async () => {
      const response = await fetch(`${this.baseUrl}/api/v1/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: this.refreshToken }),
      });

      if (!response.ok) {
        this.clearToken();
        throw new AuthError('Failed to refresh token');
      }

      const data = await response.json();
      this.token = data.access_token ?? data.accessToken;
      this.refreshToken = data.refresh_token ?? data.refreshToken ?? this.refreshToken;
      this.onTokenRefresh?.(this.token);
    })();

    try {
      await this.refreshPromise;
    } finally {
      this.refreshPromise = null;
    }
  }

  private getAuthHeaders(): Record<string, string> {
    if (this.token) {
      return { Authorization: `Bearer ${this.token}` };
    }
    return {};
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
    options?: RequestOptions
  ): Promise<T> {
    const url = new URL(`${this.baseUrl}${path}`);

    if (options?.params) {
      Object.entries(options.params).forEach(([key, value]) => {
        if (value !== undefined) {
          url.searchParams.set(key, String(value));
        }
      });
    }

    const response = await fetch(url.toString(), {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...this.getAuthHeaders(),
        ...options?.headers,
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: options?.signal,
    });

    if (response.status === 401 && this.refreshToken) {
      await this.refreshAccessToken();
      const retryResponse = await fetch(url.toString(), {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...this.getAuthHeaders(),
          ...options?.headers,
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: options?.signal,
      });

      if (!retryResponse.ok) {
        throw await this.parseError(retryResponse);
      }

      if (retryResponse.status === 204) {
        return undefined as T;
      }

      return retryResponse.json();
    }

    if (!response.ok) {
      throw await this.parseError(response);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return response.json();
  }

  private async parseError(response: Response): Promise<ApiError> {
    try {
      const error = await response.json();
      return {
        status: response.status,
        message: error.message ?? 'An unexpected error occurred',
        code: error.code,
        details: error.details,
      };
    } catch {
      return {
        status: response.status,
        message: `HTTP ${response.status}: ${response.statusText}`,
      };
    }
  }

  get<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>('GET', path, undefined, options);
  }

  post<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>('POST', path, body, options);
  }

  put<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>('PUT', path, body, options);
  }

  patch<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>('PATCH', path, body, options);
  }

  delete<T = void>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>('DELETE', path, undefined, options);
  }

  // --- Auth ---
  async login(email: string, password: string) {
    const data = await this.post<{
      access_token: string;
      refresh_token: string;
      token_type: string;
      expires_in: number;
      user?: Record<string, unknown>;
    }>('/api/v1/auth/login', { email, password });
    this.token = data.access_token;
    this.refreshToken = data.refresh_token;
    return data;
  }

  async register(data: { email: string; password: string; username: string }) {
    return this.post<Record<string, unknown>>('/api/v1/auth/register', data);
  }

  logout() {
    return this.post<void>('/api/v1/auth/logout');
  }

  async refresh(refreshToken: string) {
    const data = await this.post<{
      access_token: string;
      refresh_token: string;
      token_type?: string;
      expires_in?: number;
    }>('/api/v1/auth/refresh', { refresh_token: refreshToken });
    this.token = data.access_token;
    this.refreshToken = data.refresh_token;
    return data;
  }

  me() {
    return this.get<Record<string, unknown>>('/api/v1/auth/me');
  }

  setup2fa() {
    return this.post<{ secret: string; qr_code: string; backup_codes: string[] }>('/api/v1/auth/setup-2fa');
  }

  verify2fa(token: string) {
    return this.post<{ verified: boolean }>('/api/v1/auth/verify-2fa', { code: token });
  }

  changePassword(oldPassword: string, newPassword: string) {
    return this.put<void>('/api/v1/auth/change-password', {
      old_password: oldPassword,
      new_password: newPassword,
    });
  }

  // --- Dashboard ---
  listDashboards() {
    return this.get<Record<string, unknown>[]>('/api/v1/dashboards');
  }

  getDashboard(id: string) {
    return this.get<Record<string, unknown>>(`/api/v1/dashboards/${id}`);
  }

  createDashboard(data: Record<string, unknown>) {
    return this.post<Record<string, unknown>>('/api/v1/dashboards', data);
  }

  updateDashboard(id: string, data: Record<string, unknown>) {
    return this.put<Record<string, unknown>>(`/api/v1/dashboards/${id}`, data);
  }

  deleteDashboard(id: string) {
    return this.delete<void>(`/api/v1/dashboards/${id}`);
  }

  updateDashboardLayout(id: string, layout: Record<string, unknown>) {
    return this.patch<Record<string, unknown>>(`/api/v1/dashboards/${id}/layout`, layout);
  }

  // --- Docker ---
  listContainers(filters?: Record<string, string>) {
    return this.get<Record<string, unknown>[]>('/api/v1/docker/containers', { params: filters });
  }

  getContainer(id: string) {
    return this.get<Record<string, unknown>>(`/api/v1/docker/containers/${id}`);
  }

  getContainerStats(id: string) {
    return this.get<Record<string, unknown>>(`/api/v1/docker/containers/${id}/stats`);
  }

  getContainerLogs(id: string, params?: { tail?: number; since?: string }) {
    return this.get<string>(`/api/v1/docker/containers/${id}/logs`, { params });
  }

  containerAction(id: string, action: 'start' | 'stop' | 'restart' | 'pause' | 'unpause') {
    return this.post<void>(`/api/v1/docker/containers/${id}/${action}`);
  }

  execCommand(id: string, command: string) {
    return this.post<{ output: string }>(`/api/v1/docker/containers/${id}/exec`, { command });
  }

  listImages() {
    return this.get<Record<string, unknown>[]>('/api/v1/docker/images');
  }

  listVolumes() {
    return this.get<Record<string, unknown>[]>('/api/v1/docker/volumes');
  }

  listNetworks() {
    return this.get<Record<string, unknown>[]>('/api/v1/docker/networks');
  }

  // --- Monitoring ---
  getSystemMetrics() {
    return this.get<Record<string, unknown>>('/api/v1/monitoring/system');
  }

  getCpuHistory(params?: { period?: string }) {
    return this.get<Record<string, unknown>[]>('/api/v1/monitoring/cpu', { params });
  }

  getMemoryHistory(params?: { period?: string }) {
    return this.get<Record<string, unknown>[]>('/api/v1/monitoring/memory', { params });
  }

  getDiskHistory(params?: { period?: string }) {
    return this.get<Record<string, unknown>[]>('/api/v1/monitoring/disk', { params });
  }

  getNetworkHistory(params?: { period?: string }) {
    return this.get<Record<string, unknown>[]>('/api/v1/monitoring/network', { params });
  }

  // --- Storage ---
  listShares() {
    return this.get<Record<string, unknown>[]>('/api/v1/storage/shares');
  }

  getShare(id: string) {
    return this.get<Record<string, unknown>>(`/api/v1/storage/shares/${id}`);
  }

  // --- Alerts ---
  listAlerts(params?: { status?: string; severity?: string; limit?: number; offset?: number }) {
    return this.get<Record<string, unknown>[]>('/api/v1/alerts', { params });
  }

  getAlert(id: string) {
    return this.get<Record<string, unknown>>(`/api/v1/alerts/${id}`);
  }

  acknowledgeAlert(id: string) {
    return this.post<void>(`/api/v1/alerts/${id}/acknowledge`);
  }

  listAlertRules() {
    return this.get<Record<string, unknown>[]>('/api/v1/alerts/rules');
  }

  createAlertRule(data: Record<string, unknown>) {
    return this.post<Record<string, unknown>>('/api/v1/alerts/rules', data);
  }

  updateAlertRule(id: string, data: Record<string, unknown>) {
    return this.put<Record<string, unknown>>(`/api/v1/alerts/rules/${id}`, data);
  }

  deleteAlertRule(id: string) {
    return this.delete<void>(`/api/v1/alerts/rules/${id}`);
  }

  // --- Logs ---
  queryLogs(params?: { query?: string; limit?: number; offset?: number; startTime?: string; endTime?: string }) {
    return this.get<Record<string, unknown>[]>('/api/v1/logs', { params });
  }

  streamLogs(params?: { query?: string }) {
    return this.get<string>('/api/v1/logs/stream', { params });
  }

  // --- AI ---
  listConversations() {
    return this.get<Record<string, unknown>[]>('/api/v1/ai/conversations');
  }

  getConversation(id: string) {
    return this.get<Record<string, unknown>>(`/api/v1/ai/conversations/${id}`);
  }

  createConversation(data: { title: string; model?: string }) {
    return this.post<Record<string, unknown>>('/api/v1/ai/conversations', data);
  }

  sendMessage(conversationId: string, data: { content: string }) {
    return this.post<Record<string, unknown>>(`/api/v1/ai/conversations/${conversationId}/messages`, data);
  }

  listModels() {
    return this.get<string[]>('/api/v1/ai/models');
  }

  // --- Settings ---
  getSettings() {
    return this.get<Record<string, unknown>>('/api/v1/settings');
  }

  updateSettings(data: Record<string, unknown>) {
    return this.put<Record<string, unknown>>('/api/v1/settings', data);
  }

  // --- Users ---
  listUsers(params?: { role?: string; limit?: number; offset?: number }) {
    return this.get<Record<string, unknown>[]>('/api/v1/users', { params });
  }

  getUser(id: string) {
    return this.get<Record<string, unknown>>(`/api/v1/users/${id}`);
  }

  createUser(data: { email: string; password: string; username: string; role?: string }) {
    return this.post<Record<string, unknown>>('/api/v1/users', data);
  }

  updateUser(id: string, data: Record<string, unknown>) {
    return this.put<Record<string, unknown>>(`/api/v1/users/${id}`, data);
  }

  deleteUser(id: string) {
    return this.delete<void>(`/api/v1/users/${id}`);
  }

  // --- Health ---
  checkHealth() {
    return this.get<{ status: string; uptime: number; version: string }>('/api/v1/health');
  }

  // --- Integrations ---
  listIntegrations() {
    return this.get<Record<string, unknown>[]>('/api/v1/integrations');
  }

  getIntegration(id: string) {
    return this.get<Record<string, unknown>>(`/api/v1/integrations/${id}`);
  }

  createIntegration(data: Record<string, unknown>) {
    return this.post<Record<string, unknown>>('/api/v1/integrations', data);
  }

  updateIntegration(id: string, data: Record<string, unknown>) {
    return this.put<Record<string, unknown>>(`/api/v1/integrations/${id}`, data);
  }

  deleteIntegration(id: string) {
    return this.delete<void>(`/api/v1/integrations/${id}`);
  }

  testIntegration(id: string) {
    return this.post<{ success: boolean; message: string }>(`/api/v1/integrations/${id}/test`);
  }
}

export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthError';
  }
}
