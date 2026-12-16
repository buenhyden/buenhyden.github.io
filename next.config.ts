import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";
import { REPO_ROOT } from "./scripts/lib/workspace/repository-layout.mjs";

// The business build routes only `*.business.tsx` app files, so the
// blog's sections never compile into it; the blog build keeps Next's defaults,
// where `page.business.tsx` is not a route file.
const businessPageExtensions =
  process.env.SITE_PROFILE?.trim() === "business"
    ? { pageExtensions: ["business.tsx", "business.ts"] }
    : {};

const nextConfig = (phase: string): NextConfig => ({
  ...businessPageExtensions,
  turbopack: { root: REPO_ROOT },
  output:
    phase === PHASE_DEVELOPMENT_SERVER || process.env.PLAYWRIGHT_TEST === "1"
      ? undefined
      : "export",
  trailingSlash: true,
  // Keep the warmed fixture handlers for the bounded browser run. The default
  // 60-second eviction otherwise recompiles earlier families during the matrix.
  onDemandEntries:
    process.env.PLAYWRIGHT_TEST === "1" &&
    process.env.CONTENT_DRAFT_FIXTURES === "1"
      ? { maxInactiveAge: 1_800_000, pagesBufferLength: 24 }
      : undefined,
  // next dev writes AGENTS.md and CLAUDE.md here whenever it detects a coding
  // agent. Agent instructions for this repository are owned by the root entry
  // shims and .agents/, so a generated second instruction layer is refused.
  agentRules: false,
  cacheComponents: false,
  images: {
    unoptimized: true, // Required for static export
  },
});

export default nextConfig;
