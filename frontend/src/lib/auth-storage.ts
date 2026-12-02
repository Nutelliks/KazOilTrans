/** Local storage helpers for the auth session. */

const ACCESS_TOKEN_KEY = 'kazoiltrans.access_token';
const REFRESH_TOKEN_KEY = 'kazoiltrans.refresh_token';
const USER_KEY = 'kazoiltrans.user';

export interface StoredUser {
  id: number;
  email: string;
  full_name: string;
  role: 'ADMIN' | 'EDITOR';
  is_active: boolean;
  created_at: string;
}

function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* storage unavailable (private mode) — session simply is not persisted */
  }
}

function safeRemove(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

export const tokenStorage = {
  getAccessToken(): string | null {
    return safeGet(ACCESS_TOKEN_KEY);
  },
  getRefreshToken(): string | null {
    return safeGet(REFRESH_TOKEN_KEY);
  },
  getUser(): StoredUser | null {
    const raw = safeGet(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as StoredUser;
    } catch {
      return null;
    }
  },
  setSession(accessToken: string, refreshToken: string, user: StoredUser): void {
    safeSet(ACCESS_TOKEN_KEY, accessToken);
    safeSet(REFRESH_TOKEN_KEY, refreshToken);
    safeSet(USER_KEY, JSON.stringify(user));
  },
  setUser(user: StoredUser): void {
    safeSet(USER_KEY, JSON.stringify(user));
  },
  clear(): void {
    safeRemove(ACCESS_TOKEN_KEY);
    safeRemove(REFRESH_TOKEN_KEY);
    safeRemove(USER_KEY);
  },
};
