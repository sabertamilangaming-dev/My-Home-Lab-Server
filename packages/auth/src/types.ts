import type { Permission, Role } from '@homelab/types';

export interface JWTPayload {
  sub: string;
  userId: string;
  role: Role;
  permissions: Permission[];
  email?: string;
  username?: string;
  iat?: number;
  exp?: number;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResult {
  success: boolean;
  user?: {
    id: string;
    email: string;
    username: string;
    role: Role;
    permissions: Permission[];
  };
  error?: string;
}

export interface LoginResult {
  success: boolean;
  tokens?: TokenPair;
  user?: {
    id: string;
    email: string;
    username: string;
    role: Role;
    permissions: Permission[];
  };
  requires2fa?: boolean;
  error?: string;
}
