export const API_VERSION = 'v1';

export const APP_NAME = 'HomelabOS';

export const PAGINATION = {
  defaultPageSize: 50,
  maxPageSize: 200,
} as const;

export const WEBSOCKET_EVENTS = {
  CONTAINER_STATS: 'container:stats',
  CONTAINER_STATUS: 'container:status',
  SYSTEM_METRICS: 'system:metrics',
  ALERT: 'alert',
  LOG: 'log',
  NOTIFICATION: 'notification',
  USER_STATUS: 'user:status',
  DEPLOY_STATUS: 'deploy:status',
  BACKUP_STATUS: 'backup:status',
  STORAGE_STATUS: 'storage:status',
  NETWORK_STATUS: 'network:status',
} as const;

export type WebSocketEvent = keyof typeof WEBSOCKET_EVENTS;

export const WIDGET = {
  minWidth: 2,
  minHeight: 2,
  defaultWidth: 4,
  defaultHeight: 3,
  maxWidth: 12,
  maxHeight: 12,
} as const;

export const THEME = {
  LIGHT: 'light',
  DARK: 'dark',
  SYSTEM: 'system',
} as const;

export type ThemeMode = (typeof THEME)[keyof typeof THEME];

export const BREAKPOINTS = {
  xs: 0,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
} as const;

export type Breakpoint = keyof typeof BREAKPOINTS;

export const ROUTES = {
  login: '/login',
  dashboard: '/dashboard',
  docker: '/docker',
  monitoring: '/monitoring',
  storage: '/storage',
  network: '/network',
  settings: '/settings',
  admin: '/admin',
  ai: '/ai',
} as const;

export type Route = keyof typeof ROUTES;
