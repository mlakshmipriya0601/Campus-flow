import type { User } from '../types';
import { SESSION_KEY } from './collection';
import { usersApi } from './index';

/**
 * DEMO authentication: choosing a demo user just stores their id in localStorage.
 * There are NO passwords and NO real security. A Python backend would replace this with
 * POST /api/auth/login returning a JWT, and GET /api/auth/me for the current user.
 */
export const authApi = {
  async login(userId: string): Promise<User> {
    const user = await usersApi.get(userId);
    if (!user) throw new Error('User not found');
    if (!user.active) throw new Error('This account is deactivated');
    localStorage.setItem(SESSION_KEY, userId);
    return user;
  },
  async currentUser(): Promise<User | null> {
    const id = localStorage.getItem(SESSION_KEY);
    if (!id) return null;
    const user = await usersApi.get(id);
    return user && user.active ? user : null;
  },
  logout() {
    localStorage.removeItem(SESSION_KEY);
  },
};
