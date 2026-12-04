import "dotenv/config";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to reset the database in production.");
  process.exit(1);
}

const DATABASE_URL =
  process.env.DATABASE_URL ?? "postgres://shipminutes:shipminutes@localhost:5432/shipminutes";

async function main() {
  const sql = postgres(DATABASE_URL, { max: 1 });

  try {
    console.log("Dropping the drizzle journal and public schema...");
    await sql`drop schema if exists drizzle cascade`;
    await sql`drop schema if exists public cascade`;
    await sql`create schema public`;

    console.log("Re-applying migrations...");
    await migrate(drizzle(sql), { migrationsFolder: "./src/db/migrations" });

    console.log("Database reset complete.");
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error("Reset failed:", err);
  process.exit(1);
});
