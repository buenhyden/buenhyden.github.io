// @vitest-environment node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import { afterEach, describe, expect, it, vi } from "vitest";
const observed = vi.hoisted(() => ({
  calls: [] as unknown[],
  fail: false,
  taxonomy: {
    tags: [] as { slug: string; name: string; count: number }[],
    categories: [],
    series: [],
  },
  version: "test1",
}));
vi.mock("satori", () => ({
  default: async (element: unknown) => {
    observed.calls.push(element);
    if (observed.fail) throw new Error("synthetic render failure");
    const fill = JSON.stringify(element).includes("Changed") ? "blue" : "red";
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="${fill}"/></svg>`;
  },
}));
vi.mock("satori/package.json", () => ({
  default: {
    get version() {
      return observed.version;
    },
  },
}));
vi.mock("../../../scripts/build/generate-taxonomy-index.mjs", () => ({
  collectTaxonomy: () => observed.taxonomy,
}));
const roots: string[] = [];
afterEach(() => {
  observed.calls = [];
  observed.fail = false;
  observed.taxonomy = { tags: [], categories: [], series: [] };
  observed.version = "test1";
  vi.resetModules();
  for (const root of roots.splice(0))
    fs.rmSync(root, { recursive: true, force: true });
});
function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "og-generator-"));
  roots.push(root);
  return {
    root,
    outDir: path.join(root, "public/og"),
    contentRoot: path.join(root, "content"),
    cacheDir: path.join(root, "cache"),
    siteTitle: "example.test",
    profile: "production",
    log: () => {},
  };
}
function node(title = "Initial") {
  return {
    sourcePath: "entries/a/index.md",
    routePath: "/entries/a/",
    segments: ["entries", "a"],
    lang: "ko",
    isAlias: false,
    isBranch: false,
    meta: {
      title,
      draft: false,
      date: "2026-11-01",
      content_kind: "note",
      categories: [],
      tags: [],
    },
  };
}
describe("required OG production", () => {
  it("regenerates changed metadata even when output is newer than source", async () => {
    const f = fixture();
    const { generateOgImages } =
      await import("../../../scripts/build/generate-og-images.mjs");
    fs.mkdirSync(path.join(f.contentRoot, "entries/a"), { recursive: true });
    fs.writeFileSync(
      path.join(f.contentRoot, "entries/a/index.md"),
      "old source",
    );
    await generateOgImages({ ...f, routeMap: { a: node() } });
    const target = path.join(f.outDir, "entries/a.png");
    const before = fs.readFileSync(target);
    fs.utimesSync(target, new Date("2030-01-01"), new Date("2030-01-01"));
    await generateOgImages({ ...f, routeMap: { a: node("Changed title") } });
    expect(observed.calls).toHaveLength(2);
    expect(fs.readFileSync(target)).not.toEqual(before);
  });
  it("refreshes existing taxonomy cards when count/name changes", async () => {
    const f = fixture();
    const { generateOgImages } =
      await import("../../../scripts/build/generate-og-images.mjs");
    observed.taxonomy.tags = [{ slug: "topic", name: "Initial", count: 1 }];
    await generateOgImages({ ...f, routeMap: {} });
    observed.taxonomy.tags = [{ slug: "topic", name: "Changed", count: 2 }];
    await generateOgImages({ ...f, routeMap: {} });
    expect(observed.calls).toHaveLength(2);
    expect(JSON.stringify(observed.calls[1])).toContain("2 posts");
  });
  it.each(["satori", "sharp", "vips", "png"])(
    "reuses equal render input but invalidates changed %s version",
    async (dependency) => {
      const f = fixture();
      let generator =
        await import("../../../scripts/build/generate-og-images.mjs");
      await generator.generateOgImages({ ...f, routeMap: { a: node() } });
      await generator.generateOgImages({ ...f, routeMap: { a: node() } });
      expect(observed.calls).toHaveLength(1);
      const versions = sharp.versions as Record<string, string>;
      const original = versions[dependency];
      try {
        if (dependency === "satori") observed.version = "test2";
        else versions[dependency] = `${original}-changed`;
        vi.resetModules();
        generator =
          await import("../../../scripts/build/generate-og-images.mjs");
        await generator.generateOgImages({ ...f, routeMap: { a: node() } });
        expect(observed.calls).toHaveLength(2);
      } finally {
        if (dependency !== "satori") versions[dependency] = original;
      }
    },
  );
  it("rejects required card failure and preserves earlier valid destination", async () => {
    const f = fixture();
    const { generateOgImages } =
      await import("../../../scripts/build/generate-og-images.mjs");
    await generateOgImages({ ...f, routeMap: { a: node() } });
    const target = path.join(f.outDir, "entries/a.png");
    const before = fs.readFileSync(target);
    observed.fail = true;
    await expect(
      generateOgImages({ ...f, routeMap: { a: node("Changed") } }),
    ).rejects.toThrow(/required|failed/i);
    expect(fs.readFileSync(target)).toEqual(before);
  });
  it("returns actual child CLI failure for an unwritable required destination", () => {
    const f = fixture();
    fs.mkdirSync(path.dirname(f.outDir), { recursive: true });
    fs.writeFileSync(f.outDir, "blocked");
    const url = pathToFileURL(
      path.resolve("scripts/build/generate-og-images.mjs"),
    ).href;
    const code = `import {runOgImagesCli} from ${JSON.stringify(url)};process.exitCode=await runOgImagesCli(${JSON.stringify({ ...f, routeMap: { a: node() } })});`;
    const result = spawnSync(
      process.execPath,
      ["--input-type=module", "--eval", code],
      { encoding: "utf8", timeout: 30000 },
    );
    expect(result.error).toBeUndefined();
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("[og-images] Fatal");
    expect(result.stderr).not.toContain("does not provide an export");
  });
  it("rejects an output route that escapes its delivery root", async () => {
    const f = fixture();
    const { generateOgImages } =
      await import("../../../scripts/build/generate-og-images.mjs");
    const route = { ...node(), routePath: "/../../escaped/" };
    await expect(
      generateOgImages({ ...f, routeMap: { a: route } }),
    ).rejects.toThrow(/required|failed/i);
    expect(fs.existsSync(path.join(f.root, "escaped.png"))).toBe(false);
  });
});
