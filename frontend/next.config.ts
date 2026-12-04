import type { NextConfig } from "next";

const dockerStandalone = process.env.NEXT_OUTPUT === "standalone";

const nextConfig: NextConfig = {
  devIndicators: false,
  ...(dockerStandalone
    ? {
        output: "standalone" as const,
        outputFileTracingRoot: __dirname,
      }
    : {}),
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
