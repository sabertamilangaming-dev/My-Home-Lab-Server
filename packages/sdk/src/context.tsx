import React, { createContext, useContext, useState, useCallback, useMemo, type ReactNode } from 'react';
import { ApiClient, type ApiClientConfig } from './client';
import { createSocketClient, type SocketClient } from './socket';

export interface SDKContextValue {
  client: ApiClient;
  socket: SocketClient;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const SDKContext = createContext<SDKContextValue | null>(null);

interface SDKProviderProps {
  config: ApiClientConfig;
  children: ReactNode;
}

export function SDKProvider({ config, children }: SDKProviderProps) {
  const [isAuthenticated, setIsAuthenticated] = useState(!!config.token);
  const [isLoading, setIsLoading] = useState(false);

  const client = useMemo(() => new ApiClient(config), [config.baseUrl, config.token, config.refreshToken]);

  const socket = useMemo(
    () =>
      createSocketClient(config.baseUrl, config.token ?? undefined),
    [config.baseUrl, config.token]
  );

  const login = useCallback(
    async (email: string, password: string) => {
      setIsLoading(true);
      try {
        const result = await client.login(email, password);
        client.setToken(result.access_token);
        client.setRefreshToken(result.refresh_token);
        if (typeof window !== 'undefined') {
          localStorage.setItem('auth_tokens', JSON.stringify({
            access_token: result.access_token,
            refresh_token: result.refresh_token,
          }));
        }
        socket.connect(result.access_token);
        setIsAuthenticated(true);
      } finally {
        setIsLoading(false);
      }
    },
    [client, socket]
  );

  const logout = useCallback(() => {
    client.clearToken();
    socket.disconnect();
    setIsAuthenticated(false);
  }, [client, socket]);

  const value = useMemo<SDKContextValue>(
    () => ({
      client,
      socket,
      isAuthenticated,
      isLoading,
      login,
      logout,
    }),
    [client, socket, isAuthenticated, isLoading, login, logout]
  );

  return <SDKContext.Provider value={value}>{children}</SDKContext.Provider>;
}

export function useSDK(): SDKContextValue {
  const context = useContext(SDKContext);
  if (!context) {
    throw new Error('useSDK must be used within an SDKProvider');
  }
  return context;
}
