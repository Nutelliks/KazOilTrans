import { isDemoMode } from '@/lib/env';
import { demoCurrentUser, demoLogin } from '@/lib/demo/api';
import { http } from './http';
import type { AuthResponse, User } from '@/types';

export const authService = {
  async login(email: string, password: string): Promise<AuthResponse> {
    if (isDemoMode()) {
      return demoLogin(email, password);
    }
    return http.post<AuthResponse>('/auth/login', { email, password });
  },

  async me(): Promise<User> {
    if (isDemoMode()) {
      return demoCurrentUser();
    }
    return http.get<User>('/auth/me');
  },

  async logout(): Promise<void> {
    if (!isDemoMode()) {
      try {
        await http.post<void>('/auth/logout');
      } catch {
        /* logging out locally must always succeed */
      }
    }
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    if (isDemoMode()) {
      return;
    }
    await http.post<void>('/auth/change-password', {
      current_password: currentPassword,
      new_password: newPassword,
    });
  },
};
