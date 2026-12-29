import { DEFAULT_ROLE_PERMISSIONS } from './constants';
import type { UserProfile, UserRole } from '@/types';

export function hasRole(user: UserProfile | null, roles: UserRole[]): boolean {
  if (!user || user.accountStatus !== 'active') return false;
  return roles.includes(user.role);
}

export function hasPermission(user: UserProfile | null, permission: string): boolean {
  if (!user || user.accountStatus !== 'active') return false;
  if (user.role === 'super_admin') return true;
  if (Array.isArray(user.permissions) && user.permissions.length > 0) {
    return user.permissions.includes(permission);
  }
  return DEFAULT_ROLE_PERMISSIONS[user.role]?.includes(permission) ?? false;
}
