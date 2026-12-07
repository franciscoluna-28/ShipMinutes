"use client";

import { apiFetch } from "@/src/shared/api/client";

export type AuthSession = {
  enabled: boolean;
  authenticated: boolean;
  user: string | null;
};

export function getAuthSession(): Promise<AuthSession> {
  return apiFetch<AuthSession>("/api/v1/auth/session", { cache: "no-store" });
}

export function signIn(user: string, password: string) {
  return apiFetch<{ user: string }>("/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify({ user, password }),
  });
}

export function signOut() {
  return apiFetch<void>("/api/v1/auth/logout", { method: "POST" });
}
