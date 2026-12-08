export const BRAND = {
  name: "ShipMinutes",
  logoAlt: "ShipMinutes cat",
  description: "Scheduled shipping digests from GitHub commits",
} as const;

export type GitProviderId = "github";

export const GIT_PROVIDER_META = {
  github: {
    id: "github" as const,
    label: "GitHub",
    description: "Connect GitHub to browse repositories.",
  },
};

export const ALLOW_ADD_REPOS = true;
export const IS_DEMO = false;
export const IS_SAMPLE_MODE = process.env.NEXT_PUBLIC_SAMPLE_MODE === "true";

export const GITHUB_TOKEN_SCOPES = "repo and read:user";
export const GITHUB_PAT_URL = `https://github.com/settings/tokens/new?description=${encodeURIComponent(BRAND.name)}&scopes=repo,read:user`;
