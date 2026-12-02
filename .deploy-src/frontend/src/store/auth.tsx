import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { isDemoMode } from '@/lib/env';
import { tokenStorage } from '@/lib/auth-storage';
import type { StoredUser } from '@/lib/auth-storage';
import { authService } from '@/services/auth';
import { UNAUTHORIZED_EVENT } from '@/services/http';
import type { User } from '@/types';

export interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function storedUserToUser(stored: StoredUser): User {
  return {
    id: stored.id,
    email: stored.email,
    full_name: stored.full_name,
    role: stored.role,
    is_active: stored.is_active,
    created_at: stored.created_at,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const applyUser = useCallback((next: User | null) => {
    setUser(next);
    if (next) {
      tokenStorage.setUser(next);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    if (!tokenStorage.getAccessToken()) {
      applyUser(null);
      setIsLoading(false);
      return;
    }
    try {
      const me = await authService.me();
      applyUser(me);
    } catch {
      tokenStorage.clear();
      applyUser(null);
    } finally {
      setIsLoading(false);
    }
  }, [applyUser]);

  useEffect(() => {
    if (isDemoMode()) {
      const stored = tokenStorage.getUser();
      applyUser(stored ? storedUserToUser(stored) : null);
      setIsLoading(false);
      return;
    }
    void refreshUser();
  }, [applyUser, refreshUser]);

  useEffect(() => {
    const onUnauthorized = () => {
      setUser(null);
      setIsLoading(false);
    };
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const response = await authService.login(email, password);
      tokenStorage.setSession(response.access_token, response.refresh_token, response.user);
      applyUser(response.user);
    },
    [applyUser],
  );

  const logout = useCallback(async () => {
    await authService.logout();
    tokenStorage.clear();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'ADMIN',
      isLoading,
      login,
      logout,
      refreshUser,
    }),
    [user, isLoading, login, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return context;
}
