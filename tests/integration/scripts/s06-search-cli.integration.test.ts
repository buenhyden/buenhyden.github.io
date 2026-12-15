import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import matter from "gray-matter";
import { describe, expect, it } from "vitest";

import {
  CONTENT_ROOT,
  WEB_ROOT,
} from "../../../scripts/lib/workspace/repository-layout.mjs";
import { buildSearchIndex } from "../../../scripts/build/generate-search-index.mjs";

const routeMapPath = path.join(WEB_ROOT, "src/generated/route-map.json");
const indexPath = path.join(WEB_ROOT, "public/search-index.json");
const cliPath = path.join(WEB_ROOT, "scripts/build/generate-search-index.mjs");

function authoredMarkdownFiles(root: string): string[] {
  return fs.readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(root, entry.name);
    return entry.isDirectory()
      ? authoredMarkdownFiles(file)
      : entry.isFile() && entry.name.endsWith(".md")
        ? [file]
        : [];
  });
}

function isCurrentSearchRoute(url: string): boolean {
  const parts = url.split("/").filter(Boolean);
  const root = parts[0] === "en" ? parts[1] : parts[0];
  const detail = parts[0] === "en" ? parts.slice(2) : parts.slice(1);
  return (
    ["posts", "blog", "til"].includes(root) &&
    detail.length > 0 &&
    !(root === "til" && detail.every((part) => /^\d{1,4}$/u.test(part)))
  );
}

function digest(file: string): string {
  return createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

describe("S06 search integration boundaries", () => {
  it("matches independently parsed authored URLs to route-map and search membership", () => {
    const routeMap = JSON.parse(fs.readFileSync(routeMapPath, "utf8"));
    const authored = authoredMarkdownFiles(CONTENT_ROOT).map((file) => ({
      source: path.relative(CONTENT_ROOT, file).replaceAll("\\", "/"),
      data: matter(fs.readFileSync(file, "utf8")).data,
    }));
    const selected = authored.filter(
      ({ data }) =>
        typeof data.url === "string" && isCurrentSearchRoute(data.url),
    );
    const expectedSources = selected.map(({ source }) => source).sort();
    const mapped = Object.values(
      routeMap as Record<string, { sourcePath?: string; routePath: string }>,
    ).filter(
      (node) => node.sourcePath && expectedSources.includes(node.sourcePath),
    );
    expect(mapped.map((node) => node.sourcePath).sort()).toEqual(
      expectedSources,
    );
    const bySource = new Map(
      selected.map(({ source, data }) => [source, data]),
    );

    for (const profile of ["development", "production"] as const) {
      const expectedUrls = mapped
        .filter(
          (node) =>
            profile === "development" ||
            bySource.get(node.sourcePath!)?.draft === false,
        )
        .map((node) => node.routePath)
        .sort();
      const actualUrls = buildSearchIndex(routeMap, { profile })
        .map((item) => item.url)
        .sort();
      expect(actualUrls).toEqual(expectedUrls);
      expect(new Set(actualUrls).size).toBe(actualUrls.length);
    }
  }, 30_000);

  it("runs the real child CLI and redacts a malformed YAML source canary", () => {
    const routeMap = JSON.parse(
      fs.readFileSync(routeMapPath, "utf8"),
    ) as Record<string, { sourcePath?: string }>;
    const source = Object.values(routeMap).find((node) =>
      node.sourcePath?.startsWith("entries/"),
    )?.sourcePath;
    expect(source).toBeDefined();
    const temp = fs.mkdtempSync(path.join(os.tmpdir(), "s06-search-cli-"));
    const preload = path.join(temp, "inject.mjs");
    const marker = path.join(temp, "read-marker");
    const canary = "S06_PRIVATE_YAML_CANARY";
    const original = fs.existsSync(indexPath) ? digest(indexPath) : null;
    fs.writeFileSync(
      preload,
      `import fs from "node:fs";
import path from "node:path";
const target = path.resolve(process.env.S06_TARGET);
const publicRoot = path.resolve(process.env.S06_PUBLIC_ROOT);
const opened = new Set();
const open = fs.openSync.bind(fs);
const read = fs.readFileSync.bind(fs);
const write = fs.writeFileSync.bind(fs);
fs.openSync = (file, ...args) => {
  const fd = open(file, ...args);
  if (path.resolve(String(file)) === target) opened.add(fd);
  return fd;
};
fs.readFileSync = (file, ...args) => {
  if (typeof file === "number" && opened.has(file)) {
    write(process.env.S06_MARKER, "injected");
    return "---\\ntitle: [${canary}\\ndraft: true\\n---\\nBody";
  }
  return read(file, ...args);
};
fs.writeFileSync = (file, ...args) => {
  if (typeof file === "string" && path.resolve(file).startsWith(publicRoot + path.sep)) {
    throw new Error("fixture forbids public output writes");
  }
  return write(file, ...args);
};
`,
    );
    try {
      const child = spawnSync(
        process.execPath,
        ["--import", pathToFileURL(preload).href, cliPath],
        {
          cwd: WEB_ROOT,
          env: {
            ...process.env,
            BLOG_ENV: "production",
            S06_TARGET: path.join(CONTENT_ROOT, source!),
            S06_PUBLIC_ROOT: path.join(WEB_ROOT, "public"),
            S06_MARKER: marker,
          },
          encoding: "utf8",
          timeout: 30_000,
        },
      );
      expect(child.error).toBeUndefined();
      expect(child.status).toBe(1);
      expect(fs.existsSync(marker), child.stderr).toBe(true);
      expect(fs.readFileSync(marker, "utf8")).toBe("injected");
      expect(child.stderr).toContain("[SEARCH_INDEX_FAILED]");
      expect(child.stdout + child.stderr).not.toContain(canary);
      expect(fs.existsSync(indexPath) ? digest(indexPath) : null).toBe(
        original,
      );
    } finally {
      fs.rmSync(temp, { recursive: true, force: true });
    }
  });

  it("runs the real child CLI and redacts a malformed dictionary canary", () => {
    const temp = fs.mkdtempSync(
      path.join(os.tmpdir(), "s06-search-dictionary-"),
    );
    const preload = path.join(temp, "inject.mjs");
    const marker = path.join(temp, "read-marker");
    const canary = "S06_PRIVATE_DICTIONARY_CANARY";
    const dictionary = path.resolve(
      WEB_ROOT,
      "config/content/content-classification-dictionary.json",
    );
    const original = fs.existsSync(indexPath) ? digest(indexPath) : null;
    fs.writeFileSync(
      preload,
      `import fs from "node:fs";
import path from "node:path";
import { syncBuiltinESMExports } from "node:module";
const target = path.resolve(process.env.S06_TARGET);
const publicRoot = path.resolve(process.env.S06_PUBLIC_ROOT);
const read = fs.readFileSync.bind(fs);
const write = fs.writeFileSync.bind(fs);
fs.readFileSync = (file, ...args) => {
  if (typeof file === "string" && path.resolve(file) === target) {
    write(process.env.S06_MARKER, "injected");
    return "{\\"broken\\": \\"${canary}\\"";
  }
  return read(file, ...args);
};
fs.writeFileSync = (file, ...args) => {
  if (typeof file === "string" && path.resolve(file).startsWith(publicRoot + path.sep)) {
    throw new Error("fixture forbids public output writes");
  }
  return write(file, ...args);
};
syncBuiltinESMExports();
`,
    );
    try {
      const child = spawnSync(
        process.execPath,
        ["--import", pathToFileURL(preload).href, cliPath],
        {
          cwd: WEB_ROOT,
          env: {
            ...process.env,
            BLOG_ENV: "production",
            S06_TARGET: dictionary,
            S06_PUBLIC_ROOT: path.join(WEB_ROOT, "public"),
            S06_MARKER: marker,
          },
          encoding: "utf8",
          timeout: 30_000,
        },
      );
      expect(child.error).toBeUndefined();
      expect(child.status).toBe(1);
      expect(fs.existsSync(marker), child.stderr).toBe(true);
      expect(child.stderr).toContain("[SEARCH_INDEX_FAILED]");
      expect(child.stdout + child.stderr).not.toContain(canary);
      expect(fs.existsSync(indexPath) ? digest(indexPath) : null).toBe(
        original,
      );
    } finally {
      fs.rmSync(temp, { recursive: true, force: true });
    }
  });
});
