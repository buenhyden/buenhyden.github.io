import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { validateExportProfile } from "../../../scripts/validate/export/export-profile.mjs";

const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0))
    fs.rmSync(root, { recursive: true, force: true });
});

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "export-profile-"));
  roots.push(root);
  const contentRoot = path.join(root, "content");
  const exportDir = path.join(root, "out");
  const write = (base: string, name: string, body: string) => {
    const file = path.join(base, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, body);
  };
  write(contentRoot, "_index.md", "---\ndraft: false\n---\nHome");
  write(
    contentRoot,
    "entries/a/index.md",
    "---\nurl: /blog/a/\ndraft: true\n---\nPrivate draft",
  );
  write(exportDir, "index.html", "<h1>Home</h1>");
  write(exportDir, "search-index.json", "[]");
  const routeMap = {
    "/": {
      routePath: "/",
      sourcePath: "_index.md",
      lang: "ko",
      meta: { draft: false },
    },
    "/blog/a/": {
      routePath: "/blog/a/",
      sourcePath: "entries/a/index.md",
      lang: "ko",
      meta: { draft: true },
    },
  };
  return { contentRoot, exportDir, routeMap, write };
}

describe("independent export profile census", () => {
  it("rejects a hard-linked search input", async () => {
    const f = fixture();
    const search = path.join(f.exportDir, "search-index.json");
    fs.unlinkSync(search);
    fs.linkSync(path.join(f.exportDir, "index.html"), search);
    await expect(
      validateExportProfile({ ...f, profile: "production" }),
    ).rejects.toThrow();
  });
  it("rejects an exported page for a storage-only date bucket", async () => {
    const f = fixture();
    f.write(
      f.contentRoot,
      "collections/til/2024/_index.md",
      "---\nurl: /til/2024/\ndraft: false\n---\nBucket",
    );
    const routeMap = {
      ...f.routeMap,
      "/til/2024/": {
        routePath: "/til/2024/",
        sourcePath: "collections/til/2024/_index.md",
        lang: "ko",
        meta: { draft: false },
      },
    };
    await expect(
      validateExportProfile({ ...f, routeMap, profile: "production" }),
    ).resolves.toMatchObject({ sourceCount: 3 });
    f.write(f.exportDir, "til/2024/index.html", "Bucket");
    await expect(
      validateExportProfile({ ...f, routeMap, profile: "production" }),
    ).rejects.toThrow();
  });
  it("accepts a source-selected production export and rejects a leaked draft route", async () => {
    const f = fixture();
    expect(
      await validateExportProfile({ ...f, profile: "production" }),
    ).toMatchObject({ sourceCount: 2, selectedCount: 1, searchCount: 0 });
    f.write(f.exportDir, "blog/a/index.html", "draft");
    await expect(
      validateExportProfile({ ...f, profile: "production" }),
    ).rejects.toThrow();
  });

  it("requires the development page and exact search identity", async () => {
    const f = fixture();
    f.write(f.exportDir, "blog/a/index.html", "draft");
    await expect(
      validateExportProfile({ ...f, profile: "development" }),
    ).rejects.toThrow();
    f.write(
      f.exportDir,
      "search-index.json",
      JSON.stringify([{ urlPath: "/blog/a/", lang: "ko" }]),
    );
    expect(
      await validateExportProfile({ ...f, profile: "development" }),
    ).toMatchObject({ sourceCount: 2, selectedCount: 2, searchCount: 1 });
    f.write(
      f.exportDir,
      "search-index.json",
      JSON.stringify([
        { urlPath: "/blog/a/", lang: "ko" },
        { urlPath: "/blog/a/", lang: "ko" },
      ]),
    );
    await expect(
      validateExportProfile({ ...f, profile: "development" }),
    ).rejects.toThrow();
  });

  it("rejects missing and incorrectly typed new draft fields and stale maps", async () => {
    const f = fixture();
    f.write(
      f.contentRoot,
      "entries/a/index.md",
      '---\nurl: /blog/a/\ndraft: "false"\n---\n',
    );
    await expect(
      validateExportProfile({ ...f, profile: "development" }),
    ).rejects.toThrow();
    f.write(f.contentRoot, "entries/a/index.md", "---\nurl: /blog/a/\n---\n");
    await expect(
      validateExportProfile({ ...f, profile: "development" }),
    ).rejects.toThrow();
    f.write(
      f.contentRoot,
      "entries/a/index.md",
      "---\nurl: /blog/b/\ndraft: true\n---\n",
    );
    await expect(
      validateExportProfile({ ...f, profile: "production" }),
    ).rejects.toThrow();
  });

  it("enforces English draft state independently of the Korean page", async () => {
    const f = fixture();
    f.write(
      f.contentRoot,
      "entries/a/index.en.md",
      "---\nurl: /en/blog/a/\ndraft: false\nlocale: en\n---\nEnglish",
    );
    const routeMap = {
      ...f.routeMap,
      "/en/blog/a/": {
        routePath: "/en/blog/a/",
        sourcePath: "entries/a/index.en.md",
        lang: "en",
        meta: { draft: false },
      },
    };
    f.write(f.exportDir, "en/blog/a/index.html", "English");
    f.write(
      f.exportDir,
      "search-index.json",
      JSON.stringify([{ urlPath: "/en/blog/a/", lang: "en" }]),
    );
    expect(
      await validateExportProfile({ ...f, routeMap, profile: "production" }),
    ).toMatchObject({ sourceCount: 3, selectedCount: 2, searchCount: 1 });
    routeMap["/en/blog/a/"].meta.draft = true;
    await expect(
      validateExportProfile({ ...f, routeMap, profile: "development" }),
    ).rejects.toThrow();
  });
});
