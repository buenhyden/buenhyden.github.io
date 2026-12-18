import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";
import { REPO_ROOT } from "./scripts/lib/workspace/repository-layout.mjs";

const nextConfig = (phase: string): NextConfig => ({
  turbopack: { root: REPO_ROOT },
  output: phase === PHASE_DEVELOPMENT_SERVER ? undefined : "export",
  trailingSlash: true,
  // Agent instructions for this repository are owned by root entry shims and .agents/.
  agentRules: false,
  cacheComponents: false,
  images: {
    unoptimized: true,
  },
});

export default nextConfig;
