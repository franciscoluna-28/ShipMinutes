import type { GitProviderId } from "@/src/shared/constants";

export type ParsedRepoUrl = {
  owner: string;
  repo: string;
  provider?: GitProviderId;
};

const PATH_MARKERS = new Set([
  "-",
  "tree",
  "blob",
  "commits",
  "tags",
  "branches",
  "releases",
]);

function isHostSegment(segment: string): boolean {
  return (
    /^[^/\s]+\.[^/\s]+$/.test(segment) ||
    segment.toLowerCase() === "localhost"
  );
}

export function parseRepoUrl(input: string): ParsedRepoUrl | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  let path = trimmed.replace(/^https?:\/\//i, "");
  path = path.split(/[?#]/)[0];

  const segments = path.split("/").filter(Boolean);
  const first = segments[0];
  const host = first && isHostSegment(first) ? segments.shift() : undefined;
  const provider =
    host && host.toLowerCase().includes("github")
      ? ("github" as const)
      : undefined;

  const markerIndex = segments.findIndex(
    (segment, index) => index >= 2 && PATH_MARKERS.has(segment.toLowerCase()),
  );
  const repoPath =
    markerIndex === -1 ? segments : segments.slice(0, markerIndex);
  if (repoPath.length < 2) return null;

  const repo = repoPath[repoPath.length - 1].replace(/\.git$/i, "");
  const owner = repoPath.slice(0, -1).join("/");
  if (!owner || !repo) return null;

  const safeSegment = /^[A-Za-z0-9._-]+$/;
  const ownerSafe = owner
    .split("/")
    .every(
      (segment) =>
        safeSegment.test(segment) && segment !== "." && segment !== "..",
    );
  if (!safeSegment.test(repo) || repo === "." || repo === "..") {
    return null;
  }
  if (!ownerSafe) return null;

  return provider ? { owner, repo, provider } : { owner, repo };
}
