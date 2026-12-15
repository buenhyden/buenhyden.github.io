import path from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import {
  CONTENT_ROOT,
  REPO_ROOT,
  WEB_ROOT,
} from "../../../../scripts/lib/workspace/repository-layout.mjs";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.resetModules();
  vi.doUnmock("fs");
});

for (const cwd of [REPO_ROOT, WEB_ROOT, "/unrelated/runtime"]) {
  it.each([undefined, "", "/absolute/fixture", "relative/fixture", "   "])(
    `preserves CONTENT_ROOT=%s from ${cwd}`,
    async (override) => {
      vi.stubEnv("CONTENT_ROOT", override);
      vi.spyOn(process, "cwd").mockReturnValue(cwd);
      const readdirSync = vi.fn(() => []);
      vi.doMock("fs", () => ({
        default: {
          readdirSync,
          realpathSync: (value: string) => value,
          lstatSync: () => ({
            isSymbolicLink: () => false,
            isDirectory: () => true,
          }),
        },
      }));
      const { generateRouteMap } = await import("../../../../src/lib/indexer");
      expect(generateRouteMap()).toEqual({});
      expect(readdirSync).toHaveBeenCalledWith(
        path.resolve(override || CONTENT_ROOT),
        {
          withFileTypes: true,
        },
      );
    },
  );
}
