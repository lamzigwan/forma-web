import { http } from "@/utils/http";
import type { AuthSession, AuthUser, LoginPayload } from "./model";

export const login = (payload: LoginPayload) =>
  http.post<AuthSession>("/api/auth/login", payload, { skipAuth: true });

export const getCurrentUser = () => http.get<AuthUser>("/api/auth/me");
