import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/auth/password";

describe("password", () => {
  it("hashes and verifies a password with Argon2id", async () => {
    const hash = await hashPassword("s3cret");
    expect(hash.startsWith("$argon2id$")).toBe(true);
    await expect(verifyPassword("s3cret", hash)).resolves.toBe(true);
    await expect(verifyPassword("wrong", hash)).resolves.toBe(false);
  });

  it("rejects non-Argon2 and malformed hashes", async () => {
    await expect(verifyPassword("plain", "plain")).resolves.toBe(false);
    await expect(
      verifyPassword("x", "scrypt$16384$8$1$c2FsdA$aGFzaA"),
    ).resolves.toBe(false);
    await expect(verifyPassword("x", "$argon2id$not-a-hash")).resolves.toBe(
      false,
    );
  });
});
