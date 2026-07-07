import { io, Socket } from 'socket.io-client';

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:8001';

let socket: Socket | null = null;

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const stored = localStorage.getItem('auth_tokens');
    if (stored) {
      const tokens = JSON.parse(stored);
      return tokens.accessToken || tokens.access_token || null;
    }
  } catch {
    return null;
  }
  return null;
}

export function getSocket(): Socket {
  if (!socket) {
    const token = getToken();
    socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000,
      autoConnect: true,
      auth: token ? { token } : undefined,
      query: token ? { token } : undefined,
    });

    socket.on('connect', () => {
      console.log('[Socket] Connected:', socket?.id);
    });

    socket.on('disconnect', (reason) => {
      console.log('[Socket] Disconnected:', reason);
    });

    socket.on('connect_error', (error) => {
      console.error('[Socket] Connection error:', error.message);
      const newToken = getToken();
      if (newToken && socket) {
        socket.auth = { token: newToken };
      }
    });
  }

  return socket;
}

export function subscribeToEvent<T>(event: string, callback: (data: T) => void): () => void {
  const s = getSocket();
  s.on(event, callback);
  return () => {
    s.off(event, callback);
  };
}

export function emitEvent(event: string, data?: unknown): void {
  const s = getSocket();
  s.emit(event, data);
}

export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

export function updateSocketAuth(): void {
  const token = getToken();
  if (socket) {
    socket.auth = { token };
    if (socket.connected) {
      socket.emit('authenticate', { token });
    }
  }
}
