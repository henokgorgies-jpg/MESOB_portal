'use client';

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { api } from '@/lib/api';
import { toast } from 'sonner';

interface User {
  id: string;
  email?: string;
  phone?: string;
  firstName: string;
  lastName: string;
  roles: string[];
  institutionIds?: string[];
  emailVerified?: boolean;
  phoneVerified?: boolean;
  mfaEnabled?: boolean;
}

export interface LoginResult {
  mfaRequired: boolean;
  mfaChallengeToken?: string;
  user: User;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<LoginResult>;
  verifyMfaLogin: (challengeToken: string, code: string) => Promise<User>;
  register: (data: any) => Promise<void>;
  refreshUser: () => Promise<void>;
  logout: () => void;
  isRole: (...roles: string[]) => boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function hydrateSession() {
      try {
        const res = await api.get('/auth/me');
        if (active) {
          const meUser = res.data?.data?.user ?? res.data?.user ?? null;
          setUser(meUser);
        }
      } catch {
        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    hydrateSession();

    return () => {
      active = false;
    };
  }, []);

  const login = async (identifier: string, password: string): Promise<LoginResult> => {
    const res = await api.post(
      '/auth/login',
      { identifier, password },
      { headers: { 'X-Auth-Transport': 'cookie' } },
    );
    const payload = res.data?.data ?? res.data;
    if (payload?.mfaRequired && payload?.mfaChallengeToken) {
      return {
        mfaRequired: true,
        mfaChallengeToken: payload.mfaChallengeToken,
        user: payload.user,
      };
    }

    const loggedInUser = payload?.user;
    setUser(loggedInUser);
    toast.success(`Welcome back, ${loggedInUser.firstName}!`);
    return { mfaRequired: false, user: loggedInUser };
  };

  const verifyMfaLogin = async (challengeToken: string, code: string): Promise<User> => {
    const res = await api.post(
      '/auth/mfa/verify',
      { challengeToken, code },
      { headers: { 'X-Auth-Transport': 'cookie' } },
    );
    const payload = res.data?.data ?? res.data;
    const loggedInUser = payload?.user;
    setUser(loggedInUser);
    toast.success(`Welcome back, ${loggedInUser.firstName}!`);
    return loggedInUser;
  };

  const refreshUser = useCallback(async () => {
    try {
      const res = await api.get('/auth/me');
      const meUser = res.data?.data?.user ?? res.data?.user ?? null;
      setUser(meUser);
    } catch {
      setUser(null);
    }
  }, []);

  const register = async (data: any) => {
    const res = await api.post('/auth/register', data, {
      headers: { 'X-Auth-Transport': 'cookie' },
    });
    const registeredUser = res.data?.data?.user ?? res.data?.user;
    setUser(registeredUser);
    toast.success('Account created successfully!');
  };

  const logout = () => {
    api.post('/auth/logout', {}).catch(() => {});
    setUser(null);
    toast.info('You have been logged out.');
  };

  const isRole = useCallback(
    (...roles: string[]) => {
      return roles.some((r) => user?.roles?.includes(r));
    },
    [user],
  );

  return (
    <AuthContext.Provider
      value={{ user, loading, login, verifyMfaLogin, register, refreshUser, logout, isRole }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
