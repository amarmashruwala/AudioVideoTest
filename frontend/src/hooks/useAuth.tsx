'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { api } from '../utils/api';

export interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'super_admin' | 'tenant_admin' | 'tenant_staff';
  tenantId: string | null;
  tenantName: string | null;
  tenantSlug: string | null;
}

interface AuthContextProps {
  user: UserProfile | null;
  token: string | null;
  loading: boolean;
  login: (token: string, user: UserProfile) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextProps | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // Load credentials from localStorage on boot
    const storedToken = localStorage.getItem('saas_token');
    const storedUser = localStorage.getItem('saas_user');

    if (storedToken && storedUser) {
      setToken(storedToken);
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  // Secure route protector loop
  useEffect(() => {
    if (loading) return;

    const isPublicRoute = pathname.includes('/login') || pathname.startsWith('/play') || pathname === '/';
    
    if (!token && !isPublicRoute) {
      // Redirect to login if trying to access private panel
      router.push('/login');
    } else if (token && pathname.includes('/login')) {
      // Redirect logged-in user away from login screen
      if (user?.role === 'super_admin') {
        router.push('/admin');
      } else {
        router.push('/dashboard');
      }
    }
  }, [token, pathname, loading, user, router]);

  const login = (newToken: string, newUser: UserProfile) => {
    localStorage.setItem('saas_token', newToken);
    localStorage.setItem('saas_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);

    if (newUser.role === 'super_admin') {
      router.push('/admin');
    } else {
      router.push('/dashboard');
    }
  };

  const logout = () => {
    localStorage.removeItem('saas_token');
    localStorage.removeItem('saas_user');
    setToken(null);
    setUser(null);
    router.push('/login');
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be invoked inside an AuthProvider wrapper.');
  }
  return context;
}
