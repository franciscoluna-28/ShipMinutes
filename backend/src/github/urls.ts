export function githubCommitUrl(
  owner: string,
  repo: string,
  sha: string,
): string {
  return `https://github.com/${owner}/${repo}/commit/${sha}`;
}
