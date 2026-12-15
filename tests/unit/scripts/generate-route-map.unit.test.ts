import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import * as prettier from "prettier";
import { describe, expect, it, vi } from "vitest";

import {
  REPO_ROOT,
  WEB_ROOT,
} from "../../../scripts/lib/workspace/repository-layout.mjs";

import {
  runRouteMap,
  runRouteMapCli,
} from "../../../scripts/build/generate-route-map.mjs";
import type { RouteNode } from "../../../src/lib/indexer.ts";

const routeNode: RouteNode = {
  kind: "page",
  routePath: "/probe",
  segments: ["probe"],
  bundleDir: "content/entries/probe",
  lang: "en",
  meta: { title: "Probe", date: "2026-09-05" },
  isIndex: false,
  isBranch: false,
  sourcePath: "entries/probe/index.md",
  mediaBasePath: "/probe/",
};

describe("generate-route-map.mjs", () => {
  it("uses the same formatter bytes from repository and web working directories without writing tracked output", () => {
    const cwd = process.cwd();
    const outputFile = path.join(WEB_ROOT, "src/generated/route-map.json");
    const expected = { "/probe": routeNode };
    const rendered = `${JSON.stringify(expected, null, 2)}\n`;
    const readFile = fs.readFileSync;
    const exists = fs.existsSync;
    const read = vi
      .spyOn(fs, "readFileSync")
      .mockImplementation(((
        file: fs.PathOrFileDescriptor,
        ...args: unknown[]
      ) =>
        file === outputFile
          ? rendered
          : readFile(file, ...(args as []))) as typeof fs.readFileSync);
    const present = vi
      .spyOn(fs, "existsSync")
      .mockImplementation((file) => file === outputFile || exists(file));
    const write = vi.spyOn(fs, "writeFileSync").mockImplementation(() => {
      throw new Error("Check mode must not write tracked output");
    });
    try {
      const results = [REPO_ROOT, WEB_ROOT].map((directory) => {
        process.chdir(directory);
        return runRouteMap({
          mode: "check",
          outputFile,
          generate: () => expected,
          log: () => undefined,
        });
      });
      expect(results).toEqual([{ changed: false }, { changed: false }]);
      expect(write).not.toHaveBeenCalled();
    } finally {
      process.chdir(cwd);
      read.mockRestore();
      present.mockRestore();
      write.mockRestore();
    }
  });

  it("keeps check mode read-only and write mode at a fixed point", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "route-map-"));
    const outputFile = path.join(root, "nested", "route-map.json");
    const expected = { "/probe": routeNode };
    try {
      expect(
        runRouteMap({ mode: "check", outputFile, generate: () => expected }),
      ).toEqual({ changed: true });
      expect(fs.existsSync(outputFile)).toBe(false);

      expect(
        runRouteMap({ mode: "write", outputFile, generate: () => expected }),
      ).toEqual({ changed: true });
      const once = fs.readFileSync(outputFile, "utf8");
      expect(
        runRouteMap({ mode: "write", outputFile, generate: () => expected }),
      ).toEqual({ changed: false });
      expect(fs.readFileSync(outputFile, "utf8")).toBe(once);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it("rejects linked output without altering its other name", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "route-map-link-"));
    const sentinel = path.join(root, "sentinel");
    const outputFile = path.join(root, "route-map.json");
    try {
      fs.writeFileSync(sentinel, "unchanged");
      fs.linkSync(sentinel, outputFile);
      expect(() =>
        runRouteMap({ mode: "write", outputFile, generate: () => ({}) }),
      ).toThrow();
      expect(() =>
        runRouteMap({ mode: "check", outputFile, generate: () => ({}) }),
      ).toThrow();
      expect(fs.readFileSync(sentinel, "utf8")).toBe("unchanged");
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it("preserves the previous complete output when replacement fails", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "route-map-failure-"));
    const outputFile = path.join(root, "route-map.json");
    fs.writeFileSync(outputFile, "previous");
    const rename = vi.spyOn(fs, "renameSync").mockImplementation(() => {
      throw new Error("injected rename failure");
    });
    try {
      expect(() =>
        runRouteMap({ mode: "write", outputFile, generate: () => ({}) }),
      ).toThrow();
      expect(fs.readFileSync(outputFile, "utf8")).toBe("previous");
      expect(fs.readdirSync(root)).toEqual(["route-map.json"]);
    } finally {
      rename.mockRestore();
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it("rejects missing, combined, and unknown CLI modes", () => {
    const options = { reportError: () => undefined };
    expect(runRouteMapCli(options)).toBe(2);
    expect(runRouteMapCli({ ...options, args: ["--write", "--check"] })).toBe(
      2,
    );
    expect(runRouteMapCli({ ...options, args: ["--other"] })).toBe(2);
  });

  it("recognizes its configured formatter output as current", async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "route-map-format-"));
    const outputFile = path.join(root, "route-map.json");
    const expected = { "/probe": routeNode };
    try {
      runRouteMap({ mode: "write", outputFile, generate: () => expected });
      const config = await prettier.resolveConfig(outputFile, {
        config: path.join(REPO_ROOT, ".prettierrc.json"),
      });
      const formatted = await prettier.format(
        fs.readFileSync(outputFile, "utf8"),
        {
          ...config,
          filepath: outputFile,
        },
      );
      fs.writeFileSync(outputFile, formatted, "utf8");

      expect(
        runRouteMap({ mode: "check", outputFile, generate: () => expected }),
      ).toEqual({ changed: false });
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});
