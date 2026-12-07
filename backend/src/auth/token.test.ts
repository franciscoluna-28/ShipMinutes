import { describe, expect, it } from "vitest";
import type { AuthConfig } from "@/auth/config";
import { signSession, verifySession } from "@/auth/token";

const config: AuthConfig = {
  enabled: true,
  user: "admin",
  passwordHash: "test-password-hash",
  secret: "test-secret",
  ttlSeconds: 60,
  secure: false,
  cookieName: "sm_session",
};

describe("session token", () => {
  it("round-trips", () => {
    const token = signSession(config, 1_000_000);
    expect(verifySession(config, token, 1_000_000)).toBe(true);
  });

  it("expires", () => {
    const token = signSession(config, 1_000_000);
    expect(verifySession(config, token, 1_000_000 + 61_000)).toBe(false);
  });

  it("rejects tampering", () => {
    const token = signSession(config, 1_000_000);
    expect(verifySession(config, `${token}tampered`, 1_000_000)).toBe(false);
    expect(verifySession(config, "not-a-token", 1_000_000)).toBe(false);
  });

  it("invalidates old sessions when credentials change", () => {
    const token = signSession(config, 1_000_000);
    expect(
      verifySession(
        { ...config, passwordHash: "different-password-hash" },
        token,
        1_000_000,
      ),
    ).toBe(false);
  });
});
