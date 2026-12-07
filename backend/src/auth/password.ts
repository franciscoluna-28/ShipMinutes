import { createHash, timingSafeEqual } from "node:crypto";
import { hash as argon2Hash, verify as argon2Verify } from "@node-rs/argon2";

// OWASP minimum Argon2id configuration: 19 MiB, 2 passes, 1 lane.
const ARGON2_OPTIONS = {
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
  outputLen: 32,
} as const;

/** Hash a password with Argon2id and return a standard PHC string. */
export async function hashPassword(password: string): Promise<string> {
  return argon2Hash(password, ARGON2_OPTIONS);
}

/** Constant-time string comparison that does not leak length. */
export function timingSafeEqualString(a: string, b: string): boolean {
  const left = createHash("sha256").update(a).digest();
  const right = createHash("sha256").update(b).digest();
  return timingSafeEqual(left, right);
}

/** Verify an Argon2id PHC hash. Any other stored format is rejected. */
export async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<boolean> {
  if (!storedHash.startsWith("$argon2")) return false;
  try {
    return await argon2Verify(storedHash, password);
  } catch {
    return false;
  }
}
