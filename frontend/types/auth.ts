export interface Tenant {
  id: string;
  name: string;
  subdomain: string | null;
  max_documents: number;
  max_queries_per_day: number;
  is_active: boolean;
  created_at: string;
}

export interface AuthUser {
  id: string;
  email: string;
  username: string;
  role: string;
  is_active: boolean;
  email_verified: boolean;
  last_login: string | null;
  created_at: string;
  tenant_id: string;
}

export interface LoginRequest {
  email: string;
  password: string;
  tenant_identifier?: string | null;
}

export interface SignupRequest {
  organization_name: string;
  subdomain?: string | null;
  admin_email: string;
  admin_username: string;
  admin_password: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: "bearer";
  expires_in: number;
  user: AuthUser;
  tenant: Tenant;
}

export interface SignupResponse {
  message: string;
  tenant: Tenant;
  admin_user: AuthUser;
  access_token: string;
  token_type: "bearer";
  expires_in: number;
}

export type LoginResponse = TokenResponse;
export type RefreshTokenResponse = TokenResponse;

export interface AuthSession {
  access_token: string;
  token_type: "bearer";
  expires_in: number;
  expires_at: number;
  user: AuthUser;
  tenant: Tenant;
}

export interface ApiErrorPayload {
  detail?: string | { msg?: string; loc?: Array<string | number>; type?: string }[] | Record<string, unknown>;
  message?: string;
  error?: string;
}
