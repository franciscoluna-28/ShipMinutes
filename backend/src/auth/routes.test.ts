import { describe, expect, it } from "vitest";
import type { AuthConfig } from "@/auth/config";
import { hashPassword } from "@/auth/password";
import { buildApp } from "@/build-app";

const auth: AuthConfig = {
  enabled: true,
  user: "admin",
  passwordHash: await hashPassword("secret"),
  secret: "test-secret",
  ttlSeconds: 60,
  secure: false,
  cookieName: "sm_session",
};

function sessionCookie(headers: Record<string, unknown>): string {
  const raw = headers["set-cookie"];
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (typeof value !== "string") throw new Error("missing set-cookie");
  return value.split(";")[0]!;
}

describe("auth routes", () => {
  it("rejects protected API routes without a session", async () => {
    const app = await buildApp({ auth });
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/projects/not-a-uuid",
    });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({ error: "Unauthorized" });
    await app.close();
  });

  it("logs in and accepts the session cookie", async () => {
    const app = await buildApp({ auth });
    const login = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { user: "admin", password: "secret" },
    });

    expect(login.statusCode).toBe(200);
    const cookie = sessionCookie(login.headers);

    const response = await app.inject({
      method: "GET",
      url: "/api/v1/projects/not-a-uuid",
      headers: { cookie },
    });

    expect(response.statusCode).toBe(400);
    await app.close();
  });

  it("rejects wrong credentials without setting a cookie", async () => {
    const app = await buildApp({ auth });
    const response = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { user: "admin", password: "wrong" },
    });

    expect(response.statusCode).toBe(401);
    expect(response.headers["set-cookie"]).toBeUndefined();
    await app.close();
  });

  it("reports enabled and authenticated session state", async () => {
    const app = await buildApp({ auth });
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/auth/session",
    });

    expect(response.json()).toEqual({
      enabled: true,
      authenticated: false,
      user: null,
    });
    await app.close();
  });

  it("reports disabled auth as open", async () => {
    const app = await buildApp({ auth: null });
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/auth/session",
    });

    expect(response.json()).toEqual({
      enabled: false,
      authenticated: true,
      user: null,
    });
    await app.close();
  });

  it("lets disabled auth through to protected routes", async () => {
    const app = await buildApp({ auth: null });
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/projects/not-a-uuid",
    });

    expect(response.statusCode).toBe(400);
    await app.close();
  });
});
