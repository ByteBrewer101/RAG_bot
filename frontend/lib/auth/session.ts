import type { AuthSession, LoginResponse, SignupResponse } from "@/types/auth";

export const AUTH_SESSION_KEY = "convox.auth";
export const AUTH_REMEMBER_KEY = "convox.auth.remember";

function isBrowser() {
  return typeof window !== "undefined";
}

function computeExpiresAt(expiresIn: number): number {
  return Date.now() + Math.max(0, expiresIn) * 1000;
}

function readSessionFrom(storage: Storage): AuthSession | null {
  try {
    const raw = storage.getItem(AUTH_SESSION_KEY);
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
  return readSessionFrom(window.sessionStorage) ?? readSessionFrom(window.localStorage);
}

export type SetSessionOptions = {
  remember?: boolean;
};

export function setSession(session: AuthSession, options: SetSessionOptions = {}): void {
  if (!isBrowser()) return;
  const value = JSON.stringify(session);
  if (options.remember) {
    window.localStorage.setItem(AUTH_SESSION_KEY, value);
    window.localStorage.setItem(AUTH_REMEMBER_KEY, "1");
    window.sessionStorage.removeItem(AUTH_SESSION_KEY);
  } else {
    window.sessionStorage.setItem(AUTH_SESSION_KEY, value);
    window.localStorage.removeItem(AUTH_SESSION_KEY);
    window.localStorage.removeItem(AUTH_REMEMBER_KEY);
  }
}

export function clearSession(): void {
  if (!isBrowser()) return;
  window.sessionStorage.removeItem(AUTH_SESSION_KEY);
  window.localStorage.removeItem(AUTH_SESSION_KEY);
  window.localStorage.removeItem(AUTH_REMEMBER_KEY);
}

export function getRememberPreference(): boolean {
  if (!isBrowser()) return false;
  try {
    return window.localStorage.getItem(AUTH_REMEMBER_KEY) === "1";
  } catch {
    return false;
  }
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
