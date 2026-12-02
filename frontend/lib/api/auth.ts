import { apiRequest } from "@/lib/api/client";
import type {
  LoginRequest,
  LoginResponse,
  RefreshTokenResponse,
  SignupRequest,
  SignupResponse,
} from "@/types/auth";

export const authApi = {
  signup(payload: SignupRequest) {
    return apiRequest<SignupResponse>("/api/v1/auth/signup", {
      method: "POST",
      body: payload,
    });
  },

  login(payload: LoginRequest) {
    return apiRequest<LoginResponse>("/api/v1/auth/login", {
      method: "POST",
      body: payload,
    });
  },

  refreshToken() {
    return apiRequest<RefreshTokenResponse>("/api/v1/auth/refresh-token", {
      method: "POST",
      auth: true,
    });
  },
};
