import { randomBytes } from "node:crypto";
import { env } from "@/shared/config/env";

export const AUTH_COOKIE_NAME = "sm_session";

export type AuthConfig = {
  enabled: true;
  user: string;
  passwordHash: string;
  secret: string;
  ttlSeconds: number;
  secure: boolean;
  cookieName: string;
};

type AuthEnv = {
  NODE_ENV: string;
  PUBLIC_BASE_URL: string;
  AUTH_ENABLED: boolean;
  AUTH_USER: string;
  AUTH_PASSWORD_HASH: string;
  AUTH_SECRET: string;
  AUTH_SESSION_TTL_HOURS: number;
  AUTH_COOKIE_SECURE?: "true" | "false";
};

/**
 * Auth is required by default. Returning `null` means auth was explicitly
 * disabled (`AUTH_ENABLED=false`) and every API route is open.
 */
export function resolveAuthConfig(source: AuthEnv = env): AuthConfig | null {
  if (!source.AUTH_ENABLED) return null;

  const user = source.AUTH_USER.trim();
  // Docker Compose interpolates `$`, so `.env` values use `$$`; local dotenv
  // sees the raw value. Accept both forms.
  const passwordHash = source.AUTH_PASSWORD_HASH.trim().replace(/\$\$/g, "$");

  if (!user || !passwordHash) {
    throw new Error(
      "Auth is enabled but AUTH_USER and AUTH_PASSWORD_HASH are not set. " +
        "Generate a hash with `npm --prefix backend run auth:hash -- \"your-password\"`, " +
        "or set AUTH_ENABLED=false to intentionally run an open instance.",
    );
  }

  if (!passwordHash.startsWith("$argon2")) {
    throw new Error(
      "AUTH_PASSWORD_HASH must be an Argon2id hash (it starts with $argon2). " +
        "Generate one with `npm --prefix backend run auth:hash -- \"your-password\"`.",
    );
  }

  let secret = source.AUTH_SECRET.trim();
  if (!secret) {
    if (source.NODE_ENV === "production") {
      throw new Error(
        "AUTH_SECRET is required in production when auth is enabled. Generate one with `openssl rand -base64 32`.",
      );
    }
    secret = randomBytes(32).toString("base64url");
    console.warn(
      "AUTH_SECRET is not set; using an ephemeral secret. Sessions reset when the server restarts.",
    );
  }

  const secure =
    source.AUTH_COOKIE_SECURE === undefined
      ? source.PUBLIC_BASE_URL.startsWith("https://")
      : source.AUTH_COOKIE_SECURE === "true";

  return {
    enabled: true,
    user,
    passwordHash,
    secret,
    ttlSeconds: source.AUTH_SESSION_TTL_HOURS * 3600,
    secure,
    cookieName: AUTH_COOKIE_NAME,
  };
}
