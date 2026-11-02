'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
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
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  register: (data: any) => Promise<void>;
  logout: () => void;
  isRole: (...roles: string[]) => boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem('mesob_user');
    const token = localStorage.getItem('mesob_token');
    if (stored && token) {
      try {
        setUser(JSON.parse(stored));
      } catch {
        // corrupted storage – clear it
        localStorage.removeItem('mesob_user');
        localStorage.removeItem('mesob_token');
      }
    }
    setLoading(false);
  }, []);

  const login = async (identifier: string, password: string) => {
    const res = await api.post('/auth/login', { identifier, password });
    const { user, accessToken, refreshToken } = res.data.data;
    localStorage.setItem('mesob_token', accessToken);
    localStorage.setItem('mesob_refresh', refreshToken);
    localStorage.setItem('mesob_user', JSON.stringify(user));
    setUser(user);
    toast.success(`Welcome back, ${user.firstName}!`);
  };

  const register = async (data: any) => {
    const res = await api.post('/auth/register', data);
    const { user, accessToken, refreshToken } = res.data.data;
    localStorage.setItem('mesob_token', accessToken);
    localStorage.setItem('mesob_refresh', refreshToken);
    localStorage.setItem('mesob_user', JSON.stringify(user));
    setUser(user);
    toast.success('Account created successfully!');
  };

  const logout = () => {
    const refreshToken = localStorage.getItem('mesob_refresh');
    if (refreshToken) api.post('/auth/logout', { refreshToken }).catch(() => {});
    localStorage.removeItem('mesob_token');
    localStorage.removeItem('mesob_refresh');
    localStorage.removeItem('mesob_user');
    setUser(null);
    toast.info('You have been logged out.');
  };

  const isRole = (...roles: string[]) => {
    return roles.some((r) => user?.roles?.includes(r));
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, isRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
