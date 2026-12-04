import { execFile } from "node:child_process";

const MAX_OUTPUT_BYTES = 100 * 1024 * 1024;

export async function runGit(opts: {
  cwd?: string;
  args: string[];
  input?: string;
  timeoutMs?: number;
  label?: string;
  env?: Record<string, string>;
}): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = execFile(
      "git",
      opts.args,
      {
        cwd: opts.cwd,
        maxBuffer: MAX_OUTPUT_BYTES,
        timeout: opts.timeoutMs,
        env: opts.env ? { ...process.env, ...opts.env } : undefined,
      },
      (error, stdout, stderr) => {
        if (error) {
          const detail = (stderr || "").trim();
          const err = new Error(
            `${opts.label ?? "git"} failed${detail ? `: ${detail}` : ""}`,
          ) as Error & { code?: string };
          if (
            /not found in upstream origin|couldn't find remote ref/i.test(
              stderr || "",
            )
          ) {
            err.code = "BranchNotFound";
          }
          reject(err);
          return;
        }
        resolve(stdout);
      },
    );
    if (opts.input !== undefined) {
      child.stdin?.on("error", () => {});
      child.stdin?.end(opts.input);
    }
  });
}

export function githubAuthEnv(
  token?: string | null,
): Record<string, string> | undefined {
  if (!token) return undefined;
  const authorization = Buffer.from(`x-access-token:${token}`).toString(
    "base64",
  );
  return {
    GIT_CONFIG_COUNT: "1",
    GIT_CONFIG_KEY_0: "http.extraheader",
    GIT_CONFIG_VALUE_0: `AUTHORIZATION: basic ${authorization}`,
  };
}
