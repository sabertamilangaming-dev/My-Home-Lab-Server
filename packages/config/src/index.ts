export * from './constants';
export * from './env';

import { envConfig } from './env';
import {
  API_VERSION,
  APP_NAME,
  PAGINATION,
  WEBSOCKET_EVENTS,
  WIDGET,
  THEME,
  BREAKPOINTS,
  ROUTES,
} from './constants';

export const defaultConfig = {
  apiVersion: API_VERSION,
  appName: APP_NAME,
  pagination: PAGINATION,
  websocketEvents: WEBSOCKET_EVENTS,
  widget: WIDGET,
  theme: THEME,
  breakpoints: BREAKPOINTS,
  routes: ROUTES,
  env: envConfig,
} as const;

export class ConfigManager {
  private config: Record<string, unknown>;

  constructor(overrides?: Partial<typeof defaultConfig>) {
    this.config = {
      ...defaultConfig,
      ...overrides,
    };
  }

  get<T = unknown>(key: string): T {
    const value = this.config[key];
    if (value === undefined) {
      throw new Error(`Configuration key "${key}" not found`);
    }
    return value as T;
  }

  set(key: string, value: unknown): void {
    this.config[key] = value;
  }

  getAll(): Record<string, unknown> {
    return { ...this.config };
  }

  getEnv() {
    return envConfig;
  }
}
