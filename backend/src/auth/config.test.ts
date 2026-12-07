import { describe, expect, it } from "vitest";
import { resolveAuthConfig } from "@/auth/config";

const base = {
  NODE_ENV: "test",
  PUBLIC_BASE_URL: "http://localhost:4000",
  AUTH_ENABLED: true,
  AUTH_USER: "admin",
  AUTH_SECRET: "test-secret",
  AUTH_SESSION_TTL_HOURS: 1,
  AUTH_COOKIE_SECURE: undefined,
} as const;

describe("resolveAuthConfig", () => {
  it("normalizes Docker Compose-escaped hashes", () => {
    const config = resolveAuthConfig({
      ...base,
      AUTH_PASSWORD_HASH:
        "$$argon2id$$v=19$$m=19456,t=2,p=1$$c2FsdA$$aGFzaA",
    });

    expect(config?.passwordHash).toBe(
      "$argon2id$v=19$m=19456,t=2,p=1$c2FsdA$aGFzaA",
    );
  });

  it("rejects non-Argon2 hashes", () => {
    expect(() =>
      resolveAuthConfig({
        ...base,
        AUTH_PASSWORD_HASH: "plaintext",
      }),
    ).toThrow(/Argon2id/);
  });

  it("rejects a missing hash", () => {
    expect(() =>
      resolveAuthConfig({
        ...base,
        AUTH_PASSWORD_HASH: "",
      }),
    ).toThrow(/AUTH_PASSWORD_HASH/);
  });
});
