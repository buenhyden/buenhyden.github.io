import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("RootLayout legacy cleanup release", () => {
  it("mounts the invisible cleanup bridge for the designated transition release", () => {
    const layoutSource = fs.readFileSync(
      path.resolve(process.cwd(), "src/app/layout.tsx"),
      "utf8",
    );

    expect(layoutSource).toContain(
      'import { LegacyServiceWorkerCleanup } from "@/components/system/LegacyServiceWorkerCleanup";',
    );
    expect(layoutSource).toContain('data-legacy-cleanup-release="1"');
    expect(layoutSource).toContain("<LegacyServiceWorkerCleanup />");
  });
});
