import { describe, expect, it } from "vitest";
import { buildApp } from "@/build-app";

describe("buildApp", () => {
  it("serves the health route", async () => {
    const app = await buildApp();
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/health",
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: "ok" });

    await app.close();
  });

  it("returns the shared not-found body", async () => {
    const app = await buildApp();
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/missing",
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ error: "Not Found" });

    await app.close();
  });
});
