import { SignJWT, jwtVerify, type JWTPayload as JosePayload } from 'jose';
import type { Permission, Role } from '@homelab/types';
import { hasRequiredPermissions } from './permissions';

function getUtf8Encoder(): TextEncoder {
  return new TextEncoder();
}

function getUtf8Decoder(): TextDecoder {
  return new TextDecoder();
}

function base64UrlEncode(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function base64UrlDecode(str: string): ArrayBuffer {
  const base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
  const binaryStr = atob(padded);
  const bytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) {
    bytes[i] = binaryStr.charCodeAt(i);
  }
  return bytes.buffer;
}

function constantTimeEqual(a: ArrayBuffer, b: ArrayBuffer): boolean {
  const aBytes = new Uint8Array(a);
  const bBytes = new Uint8Array(b);

  if (aBytes.length !== bBytes.length) {
    return false;
  }

  let result = 0;
  for (let i = 0; i < aBytes.length; i++) {
    result |= aBytes[i]! ^ bBytes[i]!;
  }
  return result === 0;
}

export async function hashPassword(password: string): Promise<string> {
  const encoder = getUtf8Encoder();
  const data = encoder.encode(password);
  const hash = await crypto.subtle.digest('SHA-256', data);
  const salt = crypto.getRandomValues(new Uint8Array(16));

  const combined = new Uint8Array(salt.length + new Uint8Array(hash).length);
  combined.set(salt);
  combined.set(new Uint8Array(hash), salt.length);

  const saltB64 = base64UrlEncode(salt.buffer);
  const hashB64 = base64UrlEncode(hash);

  return `$sha256$${saltB64}$${hashB64}`;
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const parts = hash.split('$');
  if (parts.length < 4 || parts[1] !== 'sha256') {
    return false;
  }

  const saltB64 = parts[2]!;
  const storedHashB64 = parts[3]!;

  const encoder = getUtf8Encoder();
  const data = encoder.encode(password);
  const computedHash = await crypto.subtle.digest('SHA-256', data);

  const saltBuffer = base64UrlDecode(saltB64);
  const storedHashBuffer = base64UrlDecode(storedHashB64);

  const combined = new Uint8Array(saltBuffer.byteLength + computedHash.byteLength);
  combined.set(new Uint8Array(saltBuffer));
  combined.set(new Uint8Array(computedHash), saltBuffer.byteLength);

  const combinedToHash = await crypto.subtle.digest('SHA-256', combined);

  return constantTimeEqual(storedHashBuffer, combinedToHash);
}

export async function createToken(
  payload: Record<string, unknown>,
  secret: string,
  expiresIn: string
): Promise<string> {
  const secretKey = getUtf8Encoder().encode(secret);

  const jwt = await new SignJWT(payload as JosePayload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(secretKey);

  return jwt;
}

export async function verifyToken(
  token: string,
  secret: string
): Promise<Record<string, unknown>> {
  const secretKey = getUtf8Encoder().encode(secret);

  try {
    const { payload } = await jwtVerify(token, secretKey);
    return payload as unknown as Record<string, unknown>;
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`Token verification failed: ${error.message}`);
    }
    throw new Error('Token verification failed');
  }
}

export function checkPermission(
  userPermissions: Permission[],
  required: Permission[]
): boolean {
  return hasRequiredPermissions(userPermissions, required);
}

export function hasRole(userRole: Role, requiredRoles: Role[]): boolean {
  return requiredRoles.includes(userRole);
}
