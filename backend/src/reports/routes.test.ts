import { describe, expect, it } from "vitest";
import { buildApp } from "@/build-app";

describe("report routes", () => {
  it("rejects a non-uuid report id", async () => {
    const app = await buildApp();
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/reports/not-a-uuid",
    });

    expect(response.statusCode).toBe(400);
    await app.close();
  });

  it("bounds the report list limit", async () => {
    const app = await buildApp();
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/reports?limit=1000",
    });

    expect(response.statusCode).toBe(400);
    await app.close();
  });

  it("returns an HTML not-found page for a bad public link", async () => {
    const app = await buildApp();
    const response = await app.inject({
      method: "GET",
      url: "/r/not-a-uuid",
    });

    expect(response.statusCode).toBe(404);
    expect(response.headers["content-type"]).toContain("text/html");
    expect(response.body).toContain("Report not found");
    await app.close();
  });
});
