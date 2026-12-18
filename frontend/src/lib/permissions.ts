import { User } from '../types';

/**
 * Determines whether a user is authorized to view and edit the Sales portal.
 * Access is granted to users with the 'sales' or 'admin' role, or username 'tom'.
 */
export function canAccessSales(user: User | null | undefined): boolean {
  if (!user) return false;
  const role = user.role?.toLowerCase();
  if (role === 'sales' || role === 'admin') {
    return true;
  }
  return user.username?.toLowerCase() === 'tom';
}
