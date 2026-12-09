import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { SuiteUser } from '../types';

interface SuiteAuthContextValue {
  user: SuiteUser | null;
  token: string | null;
  isOnline: boolean;
  isAuthenticating: boolean;
  authError: string | null;
  clearAuthError: () => void;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (email: string, password: string, displayName: string) => Promise<void>;
  startGuestSession: () => Promise<void>;
  upgradeGuestAccount: (email: string, password: string, displayName: string) => Promise<void>;
  logout: () => void;
  suiteFetch: (path: string, init?: RequestInit) => Promise<Response>;
}

const SuiteAuthContext = createContext<SuiteAuthContextValue | null>(null);

export const SuiteAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Keep Bearer session token strictly in React memory (never persisted to localStorage)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<SuiteUser | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isAuthenticating, setIsAuthenticating] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const bootstrapStartedRef = useRef(false);
  const tokenRef = useRef<string | null>(null);

  useEffect(() => {
    tokenRef.current = token;
  }, [token]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const handleAuthRequest = useCallback(async (url: string, body?: object, useBearer = false) => {
    setIsAuthenticating(true);
    setAuthError(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (useBearer && tokenRef.current) {
        headers.Authorization = `Bearer ${tokenRef.current}`;
      }
      const res = await fetch(url, {
        method: 'POST',
        headers,
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || `Authentication failed (${res.status})`);
      }
      tokenRef.current = data.token;
      setToken(data.token);
      setUser(data.user);
    } catch (err: any) {
      setAuthError(err?.message || 'Authentication error');
      throw err;
    } finally {
      setIsAuthenticating(false);
    }
  }, []);

  const startGuestSession = useCallback(async () => {
    try {
      await handleAuthRequest('/api/suite/auth/guest');
    } catch {
      // Offline fallback guest profile so remote IndexedDB cache remains directly accessible
      setUser({
        id: 'offline_guest',
        email: null,
        displayName: 'Guest Explorer (Offline)',
        isGuest: true,
        createdAt: new Date().toISOString(),
      });
    }
  }, [handleAuthRequest]);

  // Direct entry into the Itinerary Suite without a blocking login gate
  useEffect(() => {
    if (bootstrapStartedRef.current || user) return;
    bootstrapStartedRef.current = true;
    startGuestSession();
  }, [startGuestSession, user]);

  const loginWithEmail = (email: string, password: string) =>
    handleAuthRequest('/api/suite/auth/login', { email, password });

  const registerWithEmail = (email: string, password: string, displayName: string) =>
    handleAuthRequest('/api/suite/auth/register', { email, password, displayName });

  const upgradeGuestAccount = (email: string, password: string, displayName: string) =>
    handleAuthRequest('/api/suite/auth/upgrade', { email, password, displayName }, true);

  const logout = useCallback(() => {
    tokenRef.current = null;
    setToken(null);
    setUser(null);
    setAuthError(null);
    bootstrapStartedRef.current = false;
  }, []);

  const suiteFetch = useCallback((path: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers || {});
    if (tokenRef.current) {
      headers.set('Authorization', `Bearer ${tokenRef.current}`);
    }
    if (init.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    return fetch(path, { ...init, headers });
  }, []);

  return (
    <SuiteAuthContext.Provider
      value={{
        user,
        token,
        isOnline,
        isAuthenticating,
        authError,
        clearAuthError,
        loginWithEmail,
        registerWithEmail,
        startGuestSession,
        upgradeGuestAccount,
        logout,
        suiteFetch,
      }}
    >
      {children}
    </SuiteAuthContext.Provider>
  );
};

export function useSuiteAuth(): SuiteAuthContextValue {
  const ctx = useContext(SuiteAuthContext);
  if (!ctx) {
    throw new Error('useSuiteAuth must be used inside SuiteAuthProvider');
  }
  return ctx;
}
