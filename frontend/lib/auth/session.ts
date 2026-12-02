import type { AuthSession, LoginResponse, SignupResponse } from "@/types/auth";

export const AUTH_SESSION_KEY = "convox.auth";

function isBrowser() {
  return typeof window !== "undefined";
}

function computeExpiresAt(expiresIn: number): number {
  return Date.now() + Math.max(0, expiresIn) * 1000;
}

export function toAuthSession(
  response: LoginResponse | SignupResponse,
): AuthSession {
  const user = "user" in response ? response.user : response.admin_user;
  return {
    access_token: response.access_token,
    token_type: response.token_type,
    expires_in: response.expires_in,
    expires_at: computeExpiresAt(response.expires_in),
    user,
    tenant: response.tenant,
  };
}

export function getSession(): AuthSession | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.sessionStorage.getItem(AUTH_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthSession> | null;
    if (!parsed || typeof parsed !== "object") return null;
    if (
      typeof parsed.access_token !== "string" ||
      typeof parsed.expires_at !== "number" ||
      !parsed.user ||
      !parsed.tenant
    ) {
      return null;
    }
    return parsed as AuthSession;
  } catch {
    return null;
  }
}

export function setSession(session: AuthSession): void {
  if (!isBrowser()) return;
  window.sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
}

export function clearSession(): void {
  if (!isBrowser()) return;
  window.sessionStorage.removeItem(AUTH_SESSION_KEY);
}

export function getAccessToken(): string | null {
  return getSession()?.access_token ?? null;
}

export function isSessionExpired(session: AuthSession | null = getSession()): boolean {
  if (!session) return true;
  return session.expires_at <= Date.now();
}

export function hasValidSession(session: AuthSession | null = getSession()): boolean {
  return !!session && !isSessionExpired(session);
}
