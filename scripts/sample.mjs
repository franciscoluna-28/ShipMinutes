import { spawn, spawnSync } from "node:child_process";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const isWindows = process.platform === "win32";

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: root,
    stdio: "inherit",
    shell: isWindows,
    ...options,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

function waitForPostgres() {
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    const result = spawnSync(
      "docker",
      [
        "compose",
        "exec",
        "-T",
        "db",
        "pg_isready",
        "-U",
        "shipminutes",
        "-d",
        "shipminutes",
      ],
      { cwd: root, stdio: "ignore" },
    );
    if (result.status === 0) return;
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2000);
  }
  throw new Error("Postgres did not become ready in time");
}

function stop(child) {
  if (!child || child.exitCode !== null) return;
  if (isWindows) {
    spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], {
      stdio: "ignore",
    });
    return;
  }
  child.kill("SIGTERM");
}

const sampleEnv = {
  ...process.env,
  SAMPLE_MODE: "true",
  AUTH_ENABLED: "false",
  NEXT_PUBLIC_SAMPLE_MODE: "true",
};

console.log("Starting Postgres...");
run("docker", ["compose", "up", "-d", "db"], { shell: false });

console.log("Waiting for Postgres...");
waitForPostgres();

console.log("Applying migrations...");
run("npm", ["--prefix", "backend", "run", "db:migrate"], {
  env: sampleEnv,
});

console.log("Seeding sample fixtures...");
run("npm", ["--prefix", "backend", "run", "sample:seed"], {
  env: sampleEnv,
});

console.log("Starting backend and frontend...");
const backend = spawn("npm", ["--prefix", "backend", "run", "dev"], {
  cwd: root,
  env: sampleEnv,
  stdio: "inherit",
  shell: isWindows,
});
const frontend = spawn("npm", ["--prefix", "frontend", "run", "dev"], {
  cwd: root,
  env: sampleEnv,
  stdio: "inherit",
  shell: isWindows,
});

const shutdown = () => {
  stop(backend);
  stop(frontend);
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

backend.on("exit", (code) => {
  if (code && code !== 0) {
    stop(frontend);
    process.exit(code);
  }
});
frontend.on("exit", (code) => {
  if (code && code !== 0) {
    stop(backend);
    process.exit(code);
  }
});

console.log("Sample mode is running:");
console.log("  UI:  http://localhost:3000");
console.log("  API: http://localhost:4000");
console.log("Cloning and AI generation are disabled. Press Ctrl+C to stop.");
