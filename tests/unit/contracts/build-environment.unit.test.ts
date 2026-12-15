import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("content index build environment", () => {
  it("runs preflight and Next under one profile wrapper", () => {
    const packageJson = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), "package.json"), "utf8"),
    ) as {
      scripts: Record<string, string>;
    };
    const wrapper = "node scripts/build/run-content-profile.mjs";

    expect(packageJson.scripts.dev).toBe(
      `${wrapper} --profile development --in-place -- next dev --turbopack --hostname 127.0.0.1`,
    );
    expect(packageJson.scripts.build).toBe(
      `${wrapper} --profile production -- next build`,
    );
    expect(packageJson.scripts["build:ci"]).toBe(
      `${wrapper} --profile production -- next build --webpack`,
    );
  });
});
