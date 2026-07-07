import { io, Socket } from 'socket.io-client';
import { useEffect, useRef, useCallback } from 'react';

let globalSocket: Socket | null = null;

export interface SocketClient {
  socket: Socket;
  connect(token?: string): void;
  disconnect(): void;
  isConnected(): boolean;
}

export function createSocketClient(url: string, token?: string): SocketClient {
  if (globalSocket?.connected) {
    return {
      socket: globalSocket,
      connect: (t?: string) => connectSocket(url, t),
      disconnect: () => disconnectSocket(),
      isConnected: () => globalSocket?.connected ?? false,
    };
  }

  function connectSocket(baseUrl: string, authToken?: string) {
    if (globalSocket?.connected) {
      return;
    }

    globalSocket = io(baseUrl, {
      auth: { token: authToken ?? token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 30000,
      randomizationFactor: 0.5,
      timeout: 20000,
      autoConnect: true,
    });

    globalSocket.on('connect_error', (error) => {
      console.error('Socket connection error:', error.message);
    });
  }

  function disconnectSocket() {
    if (globalSocket) {
      globalSocket.removeAllListeners();
      globalSocket.disconnect();
      globalSocket = null;
    }
  }

  if (url && !globalSocket) {
    connectSocket(url, token);
  }

  return {
    socket: globalSocket!,
    connect: (t?: string) => connectSocket(url, t),
    disconnect: () => disconnectSocket(),
    isConnected: () => globalSocket?.connected ?? false,
  };
}

export function getSocketClient(): Socket | null {
  return globalSocket;
}

export function useSocket(): Socket | null {
  return getSocketClient();
}

export function useSocketEvent<T = unknown>(
  event: string,
  handler: (data: T) => void
): void {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    const socket = getSocketClient();
    if (!socket) return;

    const wrappedHandler = (data: T) => {
      handlerRef.current(data);
    };

    socket.on(event, wrappedHandler);

    return () => {
      socket.off(event, wrappedHandler);
    };
  }, [event]);
}
