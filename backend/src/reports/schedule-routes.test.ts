import { describe, expect, it } from "vitest";
import { buildApp } from "@/build-app";

const PROJECT_ID = "11111111-1111-1111-1111-111111111111";

describe("schedule routes", () => {
  it("rejects an incomplete schedule body", async () => {
    const app = await buildApp();
    const response = await app.inject({
      method: "POST",
      url: "/api/v1/reports/schedules",
      payload: {},
    });

    expect(response.statusCode).toBe(400);
    await app.close();
  });

  it("rejects an invalid gateway", async () => {
    const app = await buildApp();
    const response = await app.inject({
      method: "POST",
      url: "/api/v1/reports/schedules",
      payload: {
        projectId: PROJECT_ID,
        branch: "main",
        gateway: "not-a-gateway",
      },
    });

    expect(response.statusCode).toBe(400);
    await app.close();
  });

  it("rejects a non-uuid schedule id", async () => {
    const app = await buildApp();
    const response = await app.inject({
      method: "POST",
      url: "/api/v1/reports/schedules/not-a-uuid/run",
    });

    expect(response.statusCode).toBe(400);
    await app.close();
  });
});
