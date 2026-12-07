import { hashPassword } from "@/auth/password";

async function main() {
  const password = process.argv[2];
  if (!password) {
    console.error('Usage: npm run auth:hash -- "your-password"');
    process.exit(1);
  }

  const hash = await hashPassword(password);
  // Escape `$` for Docker Compose env files. The app normalizes either form.
  console.log(`AUTH_PASSWORD_HASH=${hash.split("$").join("$$")}`);
}

void main();
