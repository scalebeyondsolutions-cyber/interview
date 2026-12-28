import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch, clearToken, getToken, setToken } from '../lib/api';

export interface PageItem {
  id: number;
  page_key: string;
  page_name: string;
  menu_group: string;
  route_path: string;
  sequence_order: number;
}

export interface UserInfo {
  userId: number;
  username: string;
  fullName: string;
  roleId: number;
  roleName: string;
  userType: 'staff' | 'candidate';
}

export interface PublicSettings {
  company_name: string;
  description?: string;
  logo_url?: string;
  dbNotInitialized?: boolean;
}

interface AuthContextValue {
  user: UserInfo | null;
  allowedPages: PageItem[];
  appSettings: PublicSettings;
  notifications: any[];
  loading: boolean;
  login: (username: string, password: string, loginType: 'staff' | 'candidate') => Promise<PageItem[]>;
  logout: () => void;
  refreshContext: () => Promise<void>;
  refreshPublicSettings: () => Promise<void>;
  hasPage: (pageKey: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [allowedPages, setAllowedPages] = useState<PageItem[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [appSettings, setAppSettings] = useState<PublicSettings>({
    company_name: 'Apex Exam Portal',
    description: 'Role-Based Online Examination Platform',
    logo_url: '',
  });
  const [loading, setLoading] = useState(true);

  const refreshPublicSettings = async () => {
    try {
      const data = await apiFetch<PublicSettings>('/public/settings');
      setAppSettings(data);
    } catch {
      // ignore
    }
  };

  const refreshContext = async () => {
    const token = getToken();
    if (!token) {
      setUser(null);
      setAllowedPages([]);
      setLoading(false);
      return;
    }
    try {
      const data = await apiFetch<{ user: UserInfo; allowedPages: PageItem[]; notifications: any[] }>('/auth/me');
      setUser(data.user);
      setAllowedPages(data.allowedPages || []);
      setNotifications(data.notifications || []);
    } catch {
      clearToken();
      setUser(null);
      setAllowedPages([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshPublicSettings();
    refreshContext();
  }, []);

  const login = async (username: string, password: string, loginType: 'staff' | 'candidate') => {
    const data = await apiFetch<{ token: string; user: UserInfo; allowedPages: PageItem[] }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password, loginType }),
    });
    setToken(data.token);
    setUser(data.user);
    setAllowedPages(data.allowedPages || []);
    refreshContext();
    return data.allowedPages || [];
  };

  const logout = () => {
    clearToken();
    setUser(null);
    setAllowedPages([]);
    setNotifications([]);
  };

  const hasPage = (pageKey: string) => allowedPages.some((p) => p.page_key === pageKey);

  return (
    <AuthContext.Provider
      value={{
        user,
        allowedPages,
        appSettings,
        notifications,
        loading,
        login,
        logout,
        refreshContext,
        refreshPublicSettings,
        hasPage,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
