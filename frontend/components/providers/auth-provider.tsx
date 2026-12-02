"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { authApi } from "@/lib/api/auth";
import { ApiError, AUTH_UNAUTHORIZED_EVENT } from "@/lib/api/client";
import {
  clearSession,
  getSession,
  hasValidSession,
  setSession,
  toAuthSession,
} from "@/lib/auth/session";
import type { AuthSession, LoginRequest, SignupRequest } from "@/types/auth";

type AuthStatus = "loading" | "authenticated" | "unauthenticated";

type AuthContextValue = {
  session: AuthSession | null;
  status: AuthStatus;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginRequest) => Promise<AuthSession>;
  signup: (payload: SignupRequest) => Promise<AuthSession>;
  refreshSession: () => Promise<AuthSession | null>;
  logout: () => void;
};

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [session, setSessionState] = React.useState<AuthSession | null>(null);
  const [status, setStatus] = React.useState<AuthStatus>("loading");

  React.useEffect(() => {
    const existing = getSession();
    if (hasValidSession(existing)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate persisted auth session after mount
      setSessionState(existing);
      setStatus("authenticated");
      return;
    }
    clearSession();
    setSessionState(null);
    setStatus("unauthenticated");
  }, []);

  React.useEffect(() => {
    const handleUnauthorized = () => {
      clearSession();
      setSessionState(null);
      setStatus("unauthenticated");
    };

    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
  }, []);

  React.useEffect(() => {
    if (status !== "authenticated" || !session) return;

    const msUntilExpiry = session.expires_at - Date.now();
    const timeoutId = window.setTimeout(() => {
      clearSession();
      setSessionState(null);
      setStatus("unauthenticated");
    }, Math.max(0, msUntilExpiry));

    return () => window.clearTimeout(timeoutId);
  }, [status, session]);

  const persistSession = React.useCallback((nextSession: AuthSession) => {
    setSession(nextSession);
    setSessionState(nextSession);
    setStatus("authenticated");
  }, []);

  const login = React.useCallback(
    async (payload: LoginRequest) => {
      const response = await authApi.login(payload);
      const nextSession = toAuthSession(response);
      persistSession(nextSession);
      return nextSession;
    },
    [persistSession],
  );

  const signup = React.useCallback(
    async (payload: SignupRequest) => {
      const response = await authApi.signup(payload);
      const nextSession = toAuthSession(response);
      persistSession(nextSession);
      return nextSession;
    },
    [persistSession],
  );

  const refreshSession = React.useCallback(async () => {
    try {
      const response = await authApi.refreshToken();
      const nextSession = toAuthSession(response);
      persistSession(nextSession);
      return nextSession;
    } catch (error) {
      // Clear local session only when auth is invalid/expired.
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        clearSession();
        setSessionState(null);
        setStatus("unauthenticated");
      }
      return null;
    }
  }, [persistSession]);

  const logout = React.useCallback(() => {
    clearSession();
    setSessionState(null);
    setStatus("unauthenticated");
    router.push("/login");
    router.refresh();
  }, [router]);

  const value = React.useMemo<AuthContextValue>(
    () => ({
      session,
      status,
      isLoading: status === "loading",
      isAuthenticated: status === "authenticated" && hasValidSession(session),
      login,
      signup,
      refreshSession,
      logout,
    }),
    [session, status, login, signup, refreshSession, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
