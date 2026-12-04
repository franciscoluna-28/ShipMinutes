import { describe, expect, it } from "vitest";
import { buildApp } from "@/build-app";

describe("usage routes", () => {
  it("rejects an invalid project id", async () => {
    const app = await buildApp();
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/usage?projectId=not-a-uuid",
    });

    expect(response.statusCode).toBe(400);
    await app.close();
  });

  it("bounds the usage list limit", async () => {
    const app = await buildApp();
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/usage?limit=500",
    });

    expect(response.statusCode).toBe(400);
    await app.close();
  });

  it("requires a project id for today's usage", async () => {
    const app = await buildApp();
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/usage/today",
    });

    expect(response.statusCode).toBe(400);
    await app.close();
  });
});
