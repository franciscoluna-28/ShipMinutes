import { createHmac, timingSafeEqual } from "node:crypto";
import type { AuthConfig } from "@/auth/config";

function encodeJson(value: unknown): string {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

/**
 * A short fingerprint of the configured credentials. Rotating the user,
 * password, or secret invalidates existing session cookies.
 */
function credentialVersion(config: AuthConfig): string {
  return createHmac("sha256", config.secret)
    .update(`${config.user}:${config.passwordHash}`)
    .digest("base64url")
    .slice(0, 16);
}

function signature(config: AuthConfig, payload: string): Buffer {
  return createHmac("sha256", config.secret).update(payload).digest();
}

export function signSession(
  config: AuthConfig,
  now: number = Date.now(),
): string {
  const payload = encodeJson({
    u: config.user,
    pv: credentialVersion(config),
    exp: Math.floor(now / 1000) + config.ttlSeconds,
  });
  return `${payload}.${signature(config, payload).toString("base64url")}`;
}

export function verifySession(
  config: AuthConfig,
  token: string,
  now: number = Date.now(),
): boolean {
  const separator = token.lastIndexOf(".");
  if (separator <= 0) return false;

  const payload = token.slice(0, separator);
  const provided = Buffer.from(token.slice(separator + 1), "base64url");
  const expected = signature(config, payload);

  if (
    provided.length !== expected.length ||
    !timingSafeEqual(provided, expected)
  ) {
    return false;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return false;
  }

  if (!parsed || typeof parsed !== "object") return false;
  const { u, pv, exp } = parsed as Record<string, unknown>;
  if (typeof u !== "string" || typeof pv !== "string" || typeof exp !== "number") {
    return false;
  }
  if (u !== config.user || pv !== credentialVersion(config)) return false;

  return exp > Math.floor(now / 1000);
}
