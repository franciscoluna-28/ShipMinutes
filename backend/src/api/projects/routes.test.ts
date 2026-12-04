import { describe, expect, it } from "vitest";
import { buildApp } from "@/build-app";

describe("project routes", () => {
  it("rejects an incomplete project body", async () => {
    const app = await buildApp();
    const response = await app.inject({
      method: "POST",
      url: "/api/v1/projects",
      payload: {},
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ error: "Invalid request parameters" });

    await app.close();
  });

  it("rejects a non-uuid project id", async () => {
    const app = await buildApp();
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/projects/not-a-uuid/branches",
    });

    expect(response.statusCode).toBe(400);

    await app.close();
  });

  it("bounds repository pagination", async () => {
    const app = await buildApp();
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/github/repos?perPage=1000",
    });

    expect(response.statusCode).toBe(400);

    await app.close();
  });
});
