'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  authApi,
  type LoginPayload,
  type UpdateMePayload,
} from '@/core/api/auth.api';
import { tokenStorage, userStorage } from '@/core/api/httpClient';
import type { User } from '@/core/types/crm';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<User>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateProfile: (payload: UpdateMePayload) => Promise<User>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    if (typeof window === 'undefined') return null;
    return tokenStorage.getAccess() ? userStorage.get<User>() : null;
  });
  const [isLoading, setIsLoading] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return !(tokenStorage.getAccess() && userStorage.get<User>());
  });

  const refreshProfile = useCallback(async () => {
    const access = tokenStorage.getAccess();
    if (!access) {
      tokenStorage.clear();
      setUser(null);
      setIsLoading(false);
      return;
    }

    const cached = userStorage.get<User>();
    if (cached) {
      setUser(cached);
      setIsLoading(false);
    }

    try {
      const me = await authApi.me();
      userStorage.set(me);
      setUser(me);
    } catch {
      tokenStorage.clear();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshProfile();
  }, [refreshProfile]);

  const login = useCallback(async (payload: LoginPayload) => {
    const res = await authApi.login(payload);
    tokenStorage.setTokens(res.access, res.refresh);
    userStorage.set(res.user);
    setUser(res.user);
    setIsLoading(false);
    return res.user;
  }, []);

  const updateProfile = useCallback(async (payload: UpdateMePayload) => {
    const updated = await authApi.updateMe(payload);
    userStorage.set(updated);
    setUser(updated);
    return updated;
  }, []);

  const logout = useCallback(async () => {
    const refresh = tokenStorage.getRefresh();
    try {
      if (refresh) {
        await authApi.logout(refresh);
      }
    } catch {
      // Ignore network/blacklist errors on client logout
    } finally {
      tokenStorage.clear();
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        logout,
        refreshProfile,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
