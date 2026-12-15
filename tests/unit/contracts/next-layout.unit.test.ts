import { afterEach, expect, it, vi } from "vitest";
import {
  PHASE_DEVELOPMENT_SERVER,
  PHASE_PRODUCTION_BUILD,
} from "next/constants";
import { REPO_ROOT } from "../../../scripts/lib/workspace/repository-layout.mjs";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.resetModules();
});

it.each([
  [PHASE_DEVELOPMENT_SERVER, "0", undefined],
  [PHASE_PRODUCTION_BUILD, "0", "export"],
  [PHASE_PRODUCTION_BUILD, "1", undefined],
] as const)(
  "uses the repository root for Turbopack in phase %s with PLAYWRIGHT_TEST=%s",
  async (phase, mode, output) => {
    vi.stubEnv("PLAYWRIGHT_TEST", mode);
    vi.spyOn(process, "cwd").mockReturnValue("/unrelated/runtime");
    const { default: resolveConfig } = await import("../../../next.config");
    const config =
      typeof resolveConfig === "function"
        ? resolveConfig(phase)
        : resolveConfig;
    expect(config.turbopack?.root).toBe(REPO_ROOT);
    expect(config.output).toBe(output);
    expect(config.trailingSlash).toBe(true);
    expect(config.images?.unoptimized).toBe(true);
  },
);
