// ============================================
// HOMELABOS - Shared Type Definitions
// ============================================

// -----------------------------------------------------------------------------
// ENUMS
// -----------------------------------------------------------------------------

export enum Theme {
  LIGHT = 'light',
  DARK = 'dark',
  SYSTEM = 'system',
}

export enum Role {
  ADMIN = 'admin',
  USER = 'user',
  VIEWER = 'viewer',
  OPERATOR = 'operator',
}

export enum Permission {
  DASHBOARD_READ = 'dashboard:read',
  DASHBOARD_WRITE = 'dashboard:write',
  DOCKER_READ = 'docker:read',
  DOCKER_WRITE = 'docker:write',
  DOCKER_EXEC = 'docker:exec',
  MONITORING_READ = 'monitoring:read',
  MONITORING_WRITE = 'monitoring:write',
  SETTINGS_READ = 'settings:read',
  SETTINGS_WRITE = 'settings:write',
  USERS_READ = 'users:read',
  USERS_WRITE = 'users:write',
  STORAGE_READ = 'storage:read',
  STORAGE_WRITE = 'storage:write',
  NETWORK_READ = 'network:read',
  NETWORK_WRITE = 'network:write',
  AI_CHAT = 'ai:chat',
  AI_ADMIN = 'ai:admin',
  LOGS_READ = 'logs:read',
  ALERTS_READ = 'alerts:read',
  ALERTS_WRITE = 'alerts:write',
}

export enum ContainerStatus {
  RUNNING = 'running',
  STOPPED = 'stopped',
  PAUSED = 'paused',
  RESTARTING = 'restarting',
  EXITED = 'exited',
  CREATED = 'created',
  REMOVING = 'removing',
  DEAD = 'dead',
}

export enum WidgetType {
  CPU = 'cpu',
  MEMORY = 'memory',
  GPU = 'gpu',
  DISK = 'disk',
  NETWORK = 'network',
  DOCKER = 'docker',
  UPTIME = 'uptime',
  WEATHER = 'weather',
  CLOCK = 'clock',
  NOTES = 'notes',
  BOOKMARKS = 'bookmarks',
  RSS = 'rss',
  SYSTEM_INFO = 'system_info',
  PROCESS_LIST = 'process_list',
  CONTAINER_LIST = 'container_list',
  SPEED_TEST = 'speed_test',
  TEMPERATURE = 'temperature',
  POWER_USAGE = 'power_usage',
  CUSTOM = 'custom',
}

export enum ChartType {
  LINE = 'line',
  AREA = 'area',
  BAR = 'bar',
  PIE = 'pie',
  DONUT = 'donut',
  GAUGE = 'gauge',
  RADAR = 'radar',
  HEATMAP = 'heatmap',
}

export enum Interval {
  REAL_TIME = 'realtime',
  LAST_5M = '5m',
  LAST_15M = '15m',
  LAST_1H = '1h',
  LAST_6H = '6h',
  LAST_24H = '24h',
  LAST_7D = '7d',
  LAST_30D = '30d',
  LAST_1Y = '1y',
}

export enum AlertSeverity {
  CRITICAL = 'critical',
  WARNING = 'warning',
  INFO = 'info',
  SUCCESS = 'success',
}

export enum AlertStatus {
  FIRING = 'firing',
  RESOLVED = 'resolved',
  ACKNOWLEDGED = 'acknowledged',
  SUPPRESSED = 'suppressed',
}

export enum AuthProvider {
  LOCAL = 'local',
  GITHUB = 'github',
  GOOGLE = 'google',
  DISCORD = 'discord',
  LDAP = 'ldap',
}

export enum NotificationType {
  EMAIL = 'email',
  DISCORD = 'discord',
  TELEGRAM = 'telegram',
  SLACK = 'slack',
  BROWSER_PUSH = 'browser_push',
  TOAST = 'toast',
}

export enum LogLevel {
  DEBUG = 'debug',
  INFO = 'info',
  WARNING = 'warning',
  ERROR = 'error',
  CRITICAL = 'critical',
}

export enum StorageType {
  NAS = 'nas',
  SAMBA = 'samba',
  NFS = 'nfs',
  LOCAL = 'local',
}

export enum NetworkService {
  TAILSCALE = 'tailscale',
  WIREGUARD = 'wireguard',
  CLOUDFLARE_TUNNEL = 'cloudflare_tunnel',
  PI_HOLE = 'pi_hole',
  ADGUARD = 'adguard',
  NGINX_PROXY_MANAGER = 'nginx_proxy_manager',
}

export enum DashboardLayout {
  GRID = 'grid',
  FREE = 'free',
  COLUMNS = 'columns',
  CUSTOM = 'custom',
}

// -----------------------------------------------------------------------------
// AUTHENTICATION
// -----------------------------------------------------------------------------

export interface User {
  id: string;
  email: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  role: Role;
  permissions: Permission[];
  isActive: boolean;
  isVerified: boolean;
  twoFactorEnabled: boolean;
  authProvider: AuthProvider;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LoginRequest {
  email: string;
  password: string;
  totpCode?: string;
}

export interface RegisterRequest {
  email: string;
  username: string;
  password: string;
  displayName?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface AuthState {
  user: User | null;
  tokens: AuthTokens | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

export interface TwoFactorSetup {
  secret: string;
  qrCode: string;
  backupCodes: string[];
}

export interface OAuthConfig {
  provider: AuthProvider;
  clientId: string;
  redirectUri: string;
  scope: string[];
}

// -----------------------------------------------------------------------------
// DOCKER
// -----------------------------------------------------------------------------

export interface DockerContainer {
  id: string;
  name: string;
  image: string;
  status: ContainerStatus;
  state: string;
  ports: DockerPort[];
  mounts: DockerMount[];
  networks: string[];
  created: string;
  started: string | null;
  finished: string | null;
  restartPolicy: string;
  healthStatus: string | null;
  platform: string | null;
  command: string | null;
  env: string[];
  labels: Record<string, string>;
  stats: ContainerStats | null;
}

export interface ContainerStats {
  cpuPercent: number;
  memoryUsage: number;
  memoryLimit: number;
  memoryPercent: number;
  networkRx: number;
  networkTx: number;
  blockRead: number;
  blockWrite: number;
  pids: number;
  timestamp: string;
}

export interface DockerPort {
  hostPort: number;
  containerPort: number;
  protocol: string;
  hostIp: string;
}

export interface DockerMount {
  source: string;
  destination: string;
  mode: string;
  rw: boolean;
  type: string;
}

export interface DockerImage {
  id: string;
  repository: string;
  tag: string;
  size: number;
  created: string;
  labels: Record<string, string>;
}

export interface DockerVolume {
  name: string;
  driver: string;
  mountpoint: string;
  size: number | null;
  status: string | null;
  labels: Record<string, string>;
  createdAt: string;
}

export interface DockerNetwork {
  id: string;
  name: string;
  driver: string;
  scope: string;
  subnet: string | null;
  gateway: string | null;
  containers: Record<string, DockerNetworkContainer>;
  labels: Record<string, string>;
  createdAt: string;
}

export interface DockerNetworkContainer {
  name: string;
  ipv4Address: string;
  ipv6Address: string;
  macAddress: string;
}

export interface ContainerLogOptions {
  tail: number;
  since: string | null;
  until: string | null;
  timestamps: boolean;
  follow: boolean;
  stdout: boolean;
  stderr: boolean;
}

export interface ContainerAction {
  containerId: string;
  action: 'start' | 'stop' | 'restart' | 'pause' | 'unpause' | 'kill' | 'remove';
}

export interface ContainerUpdateConfig {
  image?: string;
  restartPolicy?: string;
  env?: string[];
  labels?: Record<string, string>;
  limits?: ContainerResourceLimits;
}

export interface ContainerResourceLimits {
  cpus: number;
  memory: number;
  memoryReservation: number;
}

export interface ContainerExecRequest {
  containerId: string;
  command: string[];
  interactive: boolean;
  tty: boolean;
}

export interface ContainerExecResponse {
  execId: string;
  output: string;
  exitCode: number;
}

// -----------------------------------------------------------------------------
// MONITORING
// -----------------------------------------------------------------------------

export interface SystemMetrics {
  hostname: string;
  os: string;
  platform: string;
  arch: string;
  cpu: CpuMetrics;
  memory: MemoryMetrics;
  gpu: GpuMetrics[];
  disks: DiskMetrics[];
  network: NetworkMetrics;
  temperature: TemperatureMetrics;
  uptime: number;
  processes: number;
  loadAverage: number[];
}

export interface CpuMetrics {
  model: string;
  cores: number;
  threads: number;
  speed: number;
  usagePercent: number;
  temperature: number | null;
  governor: string;
}

export interface MemoryMetrics {
  total: number;
  used: number;
  free: number;
  available: number;
  buffers: number;
  cached: number;
  swapTotal: number;
  swapUsed: number;
  swapFree: number;
  usagePercent: number;
}

export interface GpuMetrics {
  id: string;
  name: string;
  driver: string;
  temperature: number;
  utilization: number;
  memoryTotal: number;
  memoryUsed: number;
  memoryFree: number;
  processes: GpuProcess[];
}

export interface GpuProcess {
  pid: number;
  name: string;
  memoryUsage: number;
}

export interface DiskMetrics {
  device: string;
  mountPoint: string;
  filesystem: string;
  total: number;
  used: number;
  free: number;
  usagePercent: number;
  inodes: InodeMetrics;
  ioStats: DiskIoStats;
  smartData: SmartData | null;
}

export interface InodeMetrics {
  total: number;
  used: number;
  free: number;
  usagePercent: number;
}

export interface DiskIoStats {
  readBytes: number;
  writeBytes: number;
  readOps: number;
  writeOps: number;
  readLatency: number;
  writeLatency: number;
  ioTime: number;
}

export interface SmartData {
  healthStatus: string;
  temperature: number;
  powerOnHours: number;
  reallocatedSectors: number;
  pendingSectors: number;
  uncorrectableSectors: number;
  wearLevelingCount: number;
  mediaErrors: number;
  attributes: SmartAttribute[];
}

export interface SmartAttribute {
  id: number;
  name: string;
  value: number;
  worst: number;
  thresh: number;
  raw: number;
  status: string;
}

export interface NetworkMetrics {
  hostname: string;
  interfaces: NetworkInterface[];
  defaultGateway: string | null;
  dnsServers: string[];
  internetSpeed: InternetSpeed | null;
}

export interface NetworkInterface {
  name: string;
  mac: string;
  ipv4: string[];
  ipv6: string[];
  speed: number | null;
  duplex: string | null;
  mtu: number;
  rxBytes: number;
  txBytes: number;
  rxPackets: number;
  txPackets: number;
  rxErrors: number;
  txErrors: number;
  rxDropped: number;
  txDropped: number;
  status: string;
}

export interface InternetSpeed {
  downloadMbps: number;
  uploadMbps: number;
  latencyMs: number;
  jitterMs: number;
  server: string;
  timestamp: string;
}

export interface TemperatureMetrics {
  cpu: number | null;
  gpu: number[];
  motherboard: number | null;
  storage: number[];
}

// -----------------------------------------------------------------------------
// DASHBOARD & WIDGETS
// -----------------------------------------------------------------------------

export interface Dashboard {
  id: string;
  name: string;
  description: string | null;
  layout: DashboardLayout;
  columns: number;
  rows: number;
  isDefault: boolean;
  isPublic: boolean;
  tags: string[];
  userId: string;
  widgets: DashboardWidget[];
  createdAt: string;
  updatedAt: string;
}

export interface DashboardWidget {
  id: string;
  type: WidgetType;
  title: string;
  description: string | null;
  position: WidgetPosition;
  size: WidgetSize;
  config: WidgetConfig;
  chartType: ChartType | null;
  dataSource: string | null;
  refreshInterval: number;
  isVisible: boolean;
  isLocked: boolean;
  dashboardId: string;
}

export interface WidgetPosition {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface WidgetSize {
  minW: number;
  maxW: number;
  minH: number;
  maxH: number;
}

export interface WidgetConfig {
  showHeader: boolean;
  showBorder: boolean;
  animation: boolean;
  backgroundColor: string | null;
  textColor: string | null;
  opacity: number;
  blur: number;
  borderRadius: number;
  [key: string]: unknown;
}

// -----------------------------------------------------------------------------
// ALERTS
// -----------------------------------------------------------------------------

export interface Alert {
  id: string;
  name: string;
  message: string;
  severity: AlertSeverity;
  status: AlertStatus;
  source: string;
  labels: Record<string, string>;
  annotations: Record<string, string>;
  startsAt: string;
  endsAt: string | null;
  generatorURL: string | null;
  acknowledgedBy: string | null;
  acknowledgedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AlertRule {
  id: string;
  name: string;
  description: string | null;
  condition: string;
  severity: AlertSeverity;
  duration: string;
  enabled: boolean;
  labels: Record<string, string>;
  annotations: Record<string, string>;
  frequency: number;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

// -----------------------------------------------------------------------------
// LOGS
// -----------------------------------------------------------------------------

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  source: string;
  containerId: string | null;
  containerName: string | null;
  service: string;
  metadata: Record<string, string>;
}

export interface LogQuery {
  query: string;
  startTime: string;
  endTime: string;
  limit: number;
  offset: number;
  levels: LogLevel[];
  sources: string[];
  containers: string[];
}

// -----------------------------------------------------------------------------
// STORAGE
// -----------------------------------------------------------------------------

export interface StorageShare {
  id: string;
  name: string;
  type: StorageType;
  path: string;
  totalSpace: number;
  usedSpace: number;
  freeSpace: number;
  permissions: string;
  isOnline: boolean;
  clients: number;
  options: Record<string, string>;
  createdAt: string;
}

// -----------------------------------------------------------------------------
// AI ASSISTANT
// -----------------------------------------------------------------------------

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  model: string;
  tokens: number;
  context: ChatContext | null;
}

export interface ChatContext {
  containerId: string | null;
  logQuery: string | null;
  alertId: string | null;
  systemMetrics: boolean;
}

export interface ChatConversation {
  id: string;
  title: string;
  model: string;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface AIModel {
  id: string;
  name: string;
  provider: 'ollama' | 'openai';
  model: string;
  size: number;
  quantization: string | null;
  isRunning: boolean;
}

// -----------------------------------------------------------------------------
// NOTIFICATIONS
// -----------------------------------------------------------------------------

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  severity: AlertSeverity;
  read: boolean;
  actionUrl: string | null;
  userId: string;
  createdAt: string;
}

export interface NotificationConfig {
  type: NotificationType;
  enabled: boolean;
  config: Record<string, string>;
  userId: string;
}

// -----------------------------------------------------------------------------
// RBAC / PERMISSIONS
// -----------------------------------------------------------------------------

export interface RoleDefinition {
  role: Role;
  permissions: Permission[];
  description: string;
  isSystem: boolean;
}

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  [Role.ADMIN]: Object.values(Permission),
  [Role.USER]: [
    Permission.DASHBOARD_READ,
    Permission.DASHBOARD_WRITE,
    Permission.DOCKER_READ,
    Permission.MONITORING_READ,
    Permission.STORAGE_READ,
    Permission.NETWORK_READ,
    Permission.AI_CHAT,
    Permission.LOGS_READ,
    Permission.ALERTS_READ,
  ],
  [Role.OPERATOR]: [
    Permission.DASHBOARD_READ,
    Permission.DASHBOARD_WRITE,
    Permission.DOCKER_READ,
    Permission.DOCKER_WRITE,
    Permission.DOCKER_EXEC,
    Permission.MONITORING_READ,
    Permission.STORAGE_READ,
    Permission.STORAGE_WRITE,
    Permission.NETWORK_READ,
    Permission.AI_CHAT,
    Permission.LOGS_READ,
    Permission.ALERTS_READ,
    Permission.ALERTS_WRITE,
  ],
  [Role.VIEWER]: [
    Permission.DASHBOARD_READ,
    Permission.DOCKER_READ,
    Permission.MONITORING_READ,
    Permission.STORAGE_READ,
    Permission.NETWORK_READ,
    Permission.LOGS_READ,
    Permission.ALERTS_READ,
  ],
};

// -----------------------------------------------------------------------------
// API RESPONSES
// -----------------------------------------------------------------------------

export interface ApiResponse<T = unknown> {
  data: T;
  message: string;
  success: boolean;
  timestamp: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

export interface ApiError {
  message: string;
  code: string;
  status: number;
  details: unknown;
  timestamp: string;
  path: string;
}

// -----------------------------------------------------------------------------
// WEBSOCKET EVENTS
// -----------------------------------------------------------------------------

export enum SocketEvent {
  // System metrics
  SYSTEM_METRICS = 'system:metrics',
  CPU_UPDATE = 'system:cpu',
  MEMORY_UPDATE = 'system:memory',
  DISK_UPDATE = 'system:disk',
  NETWORK_UPDATE = 'system:network',
  GPU_UPDATE = 'system:gpu',
  TEMPERATURE_UPDATE = 'system:temperature',

  // Docker
  DOCKER_CONTAINER_STATS = 'docker:container:stats',
  DOCKER_CONTAINER_STATE = 'docker:container:state',
  DOCKER_CONTAINER_LOG = 'docker:container:log',
  DOCKER_EVENT = 'docker:event',

  // Alerts
  ALERT_CREATED = 'alert:created',
  ALERT_UPDATED = 'alert:updated',
  ALERT_RESOLVED = 'alert:resolved',

  // Notifications
  NOTIFICATION_CREATED = 'notification:created',

  // Logs
  LOG_STREAM = 'log:stream',

  // Speed test
  SPEED_TEST_PROGRESS = 'speedtest:progress',
  SPEED_TEST_COMPLETE = 'speedtest:complete',

  // Connection
  CONNECT = 'connect',
  DISCONNECT = 'disconnect',
  ERROR = 'error',
  AUTHENTICATE = 'authenticate',
  AUTHENTICATED = 'authenticated',
}

export interface SocketMessage<T = unknown> {
  event: string;
  data: T;
  timestamp: string;
  room: string | null;
}

// -----------------------------------------------------------------------------
// METRICS HISTORY
// -----------------------------------------------------------------------------

export interface MetricsHistoryPoint {
  timestamp: string;
  value: number;
}

export interface MetricsHistorySeries {
  name: string;
  data: MetricsHistoryPoint[];
  labels: Record<string, string>;
}

export interface MetricsHistory {
  period: Interval;
  series: MetricsHistorySeries[];
}

// -----------------------------------------------------------------------------
// PAGINATION / FILTERS
// -----------------------------------------------------------------------------

export interface PaginationParams {
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface SearchParams extends PaginationParams {
  query?: string;
  filters?: Record<string, string>;
}

export interface ContainerFilter extends PaginationParams {
  status?: ContainerStatus;
  name?: string;
  image?: string;
  network?: string;
}

// -----------------------------------------------------------------------------
// COMMAND PALETTE
// -----------------------------------------------------------------------------

export interface CommandPaletteItem {
  id: string;
  title: string;
  description: string;
  category: string;
  icon: string;
  shortcut: string[];
  action: string;
  params: Record<string, string>;
}

// ============================================
// HEALTH
// ============================================

export interface HealthCheck {
  status: 'healthy' | 'degraded' | 'unhealthy';
  version: string;
  uptime: number;
  timestamp: string;
  checks: Record<string, HealthCheckComponent>;
}

export interface HealthCheckComponent {
  status: 'healthy' | 'degraded' | 'unhealthy';
  latency: number;
  error: string | null;
  lastChecked: string;
}

// ============================================
// INTEGRATIONS
// ============================================

export interface Integration {
  id: string;
  name: string;
  type: string;
  enabled: boolean;
  config: Record<string, unknown>;
  status: 'connected' | 'disconnected' | 'error';
  lastSyncAt: string | null;
  createdAt: string;
}

export type {
  CpuMetrics,
  MemoryMetrics,
  GpuMetrics,
  DiskMetrics,
  NetworkMetrics,
  TemperatureMetrics,
  InternetSpeed,
  SmartData,
  SmartAttribute,
  GpuProcess,
  DiskIoStats,
  InodeMetrics,
  NetworkInterface,
  DockerContainer,
  ContainerStats,
  DockerPort,
  DockerMount,
  DockerImage,
  DockerVolume,
  DockerNetwork,
  DockerNetworkContainer,
  ContainerLogOptions,
  ContainerAction,
  ContainerUpdateConfig,
  ContainerResourceLimits,
  ContainerExecRequest,
  ContainerExecResponse,
  Dashboard,
  DashboardWidget,
  WidgetPosition,
  WidgetSize,
  WidgetConfig,
  Alert,
  AlertRule,
  LogEntry,
  LogQuery,
  ChatMessage,
  ChatContext,
  ChatConversation,
  Notification,
  NotificationConfig,
  StorageShare,
  RoleDefinition,
  SystemMetrics,
  HealthCheck,
  HealthCheckComponent,
  ApiResponse,
  PaginatedResponse,
  ApiError,
  SocketMessage,
  MetricsHistory,
  MetricsHistoryPoint,
  MetricsHistorySeries,
  AuthTokens,
  TwoFactorSetup,
  OAuthConfig,
  LoginRequest,
  RegisterRequest,
  RefreshTokenRequest,
  AuthState,
  Integration,
  PaginationParams,
  SearchParams,
  ContainerFilter,
  CommandPaletteItem,
};
