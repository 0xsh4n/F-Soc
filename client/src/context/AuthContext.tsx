import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { api, setAuthToken } from '../api/client';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  employeeId: string;
  role: string;
  isAdmin: boolean;
  experienceLevel: number;
  streak: number;
  bestStreak: number;
  accuracy: number;
  securityLevel: string;
}

interface AuthState {
  user: AuthUser | null;
  loading: boolean;
  login: (identity: string, password: string, remember: boolean) => Promise<void>;
  register: (data: { name: string; email: string; employeeId: string; password: string; role?: string }) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
    } catch {
      setUser(null);
    }
  }

  useEffect(() => {
    refresh().finally(() => setLoading(false));
  }, []);

  async function login(identity: string, password: string, remember: boolean) {
    const { data } = await api.post('/auth/login', { identity, password, remember });
    if (data.token) setAuthToken(data.token);
    setUser(data.user);
  }

  async function register(payload: { name: string; email: string; employeeId: string; password: string; role?: string }) {
    const { data } = await api.post('/auth/register', payload);
    if (data.token) setAuthToken(data.token);
    setUser(data.user);
  }

  async function logout() {
    try {
      await api.post('/auth/logout');
    } finally {
      setAuthToken(null);
      setUser(null);
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
