import type { Permission, Role } from '@homelab/types';

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  admin: ['*'],
  operator: [
    'docker:read',
    'docker:write',
    'monitoring:read',
    'storage:read',
    'storage:write',
    'network:read',
    'alerts:read',
    'alerts:write',
    'logs:read',
    'settings:read',
  ],
  viewer: [
    'docker:read',
    'monitoring:read',
    'storage:read',
    'network:read',
    'alerts:read',
    'logs:read',
  ],
  user: [
    'docker:read',
    'monitoring:read',
    'alerts:read',
    'logs:read',
  ],
};

export function getPermissionsForRole(role: Role): Permission[] {
  return ROLE_PERMISSIONS[role] ?? [];
}

export function hasRequiredPermissions(
  userPermissions: Permission[],
  required: Permission[]
): boolean {
  if (userPermissions.includes('*')) {
    return true;
  }
  return required.every((perm) => userPermissions.includes(perm));
}
