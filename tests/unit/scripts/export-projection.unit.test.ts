import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { validateExportProjection } from "../../../scripts/validate/export/export-projection.mjs";

const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0))
    fs.rmSync(root, { recursive: true, force: true });
});

function fixture() {
  const exportDir = fs.mkdtempSync(path.join(os.tmpdir(), "projection-"));
  roots.push(exportDir);
  const write = (name: string, data: string) => {
    const file = path.join(exportDir, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, data);
  };
  const route = (url: string, alternate = true) =>
    `<html><head><link rel="canonical" href="https://example.org${url}">${alternate ? '<link rel="alternate" hreflang="ko" href="https://example.org/posts/a/"><link rel="alternate" hreflang="en" href="https://example.org/en/posts/a/">' : ""}<meta property="og:image" content="https://example.org/media/a.png"></head><body><img src="/media/a.png"></body></html>`;
  const sitemap = (routes: string[]) =>
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${routes.map((url) => `<url><loc>https://example.org${url}</loc></url>`).join("")}</urlset>`;
  const expectations = [
    {
      route: "/posts/a/",
      selected: true,
      bucket: false,
      locale: "ko",
      identity: "entries/a/index.md",
    },
    {
      route: "/en/posts/a/",
      selected: true,
      bucket: false,
      locale: "en",
      identity: "entries/a/index.md",
    },
    {
      route: "/blog/draft/",
      selected: false,
      bucket: false,
      locale: "ko",
      identity: "entries/draft/index.md",
    },
  ];
  write("sitemap.xml", sitemap(["/posts/a/", "/en/posts/a/", "/search/"]));
  write("posts/a/index.html", route("/posts/a/"));
  write("en/posts/a/index.html", route("/en/posts/a/"));
  write("search/index.html", route("/search/", false));
  write("posts/a/index.txt", "rsc");
  write("en/posts/a/index.txt", "rsc");
  write("media/a.png", "synthetic bytes");
  return {
    exportDir,
    expectations,
    write,
    route,
    sitemap,
    expectedOrigin: "https://example.org",
  };
}

describe("authored sitemap and projection evidence", () => {
  it("validates each source and img srcset candidate including inline data images", async () => {
    const f = fixture();
    f.write("media/b.png", "synthetic bytes");
    f.write(
      "posts/a/index.html",
      f
        .route("/posts/a/")
        .replace(
          "<body>",
          '<body><picture><source srcset="/media/a.png 1x, /media/b.png 2x"><img src="/media/a.png" srcset="data:image/png;base64,YWJj 1x, /media/b.png 2x"></picture>',
        ),
    );
    await expect(validateExportProjection(f)).resolves.toMatchObject({
      imageReferences: 10,
    });
    f.write(
      "posts/a/index.html",
      f
        .route("/posts/a/")
        .replace(
          "<body>",
          '<body><source srcset="/media/a.png 1x, /media/missing.png 2x">',
        ),
    );
    await expect(validateExportProjection(f)).rejects.toThrow();
    f.write(
      "posts/a/index.html",
      f
        .route("/posts/a/")
        .replace(
          "<body>",
          '<body><img src="/media/a.png" srcset="/media/a.png 1x, javascript:alert(1) 2x">',
        ),
    );
    await expect(validateExportProjection(f)).rejects.toThrow();
    f.write(
      "posts/a/index.html",
      f
        .route("/posts/a/")
        .replace(
          "<body>",
          '<body><source srcset="https://cdn.example/a.webp 1x, javascript:alert(1) 2x">',
        ),
    );
    await expect(validateExportProjection(f)).rejects.toThrow();
    f.write(
      "posts/a/index.html",
      f
        .route("/posts/a/")
        .replace(
          "<body>",
          '<body><source srcset="data:image/png,a,b 1x, /media/b.png 2x"><img srcset="/media/a.png 320w, /media/b.png 640w">',
        ),
    );
    await expect(validateExportProjection(f)).resolves.toMatchObject({
      imageReferences: 9,
    });
    f.write(
      "posts/a/index.html",
      f
        .route("/posts/a/")
        .replace(
          "<body>",
          '<body><source srcset="/media/a.png 1x, data:image/svg+xml,evil 2x">',
        ),
    );
    await expect(validateExportProjection(f)).rejects.toThrow();
    f.write(
      "posts/a/index.html",
      f
        .route("/posts/a/")
        .replace("<body>", '<body><img srcset="/media/a.png 1x 2x">'),
    );
    await expect(validateExportProjection(f)).rejects.toThrow();
  }, 20000);
  it("rejects a different profile origin and unsafe or missing picture sources", async () => {
    const f = fixture();
    await expect(
      validateExportProjection({
        ...f,
        expectedOrigin: "https://other.example",
      }),
    ).rejects.toThrow();
    f.write(
      "posts/a/index.html",
      f
        .route("/posts/a/")
        .replace("<body>", '<body><source srcset="javascript:alert(1)">'),
    );
    await expect(validateExportProjection(f)).rejects.toThrow();
    f.write(
      "posts/a/index.html",
      f
        .route("/posts/a/")
        .replace("<body>", '<body><source srcset="/media/missing.webp">'),
    );
    await expect(validateExportProjection(f)).rejects.toThrow();
  });
  it("accepts app-owned sitemap routes and real reciprocal translations", async () => {
    const f = fixture();
    expect(await validateExportProjection(f)).toMatchObject({
      sitemapCount: 3,
      selectedSourceCount: 2,
      imageReferences: 6,
    });
  });

  it("rejects excluded draft routes, missing source routes and malformed sitemap", async () => {
    const f = fixture();
    f.write(
      "sitemap.xml",
      f.sitemap(["/posts/a/", "/en/posts/a/", "/blog/draft/"]),
    );
    await expect(validateExportProjection(f)).rejects.toThrow();
    f.write("sitemap.xml", f.sitemap(["/posts/a/"]));
    await expect(validateExportProjection(f)).rejects.toThrow();
    f.write("sitemap.xml", "<urlset><url><loc>not closed</urlset>");
    await expect(validateExportProjection(f)).rejects.toThrow();
  });

  it("rejects missing reciprocal alternate, wrong canonical and missing image", async () => {
    const f = fixture();
    f.write("en/posts/a/index.html", f.route("/en/posts/a/", false));
    await expect(validateExportProjection(f)).rejects.toThrow();
    f.write("en/posts/a/index.html", f.route("/posts/a/"));
    await expect(validateExportProjection(f)).rejects.toThrow();
    f.write("en/posts/a/index.html", f.route("/en/posts/a/"));
    fs.unlinkSync(path.join(f.exportDir, "media/a.png"));
    await expect(validateExportProjection(f)).rejects.toThrow();
  });

  it("rejects missing source RSC and an excluded draft RSC file", async () => {
    const f = fixture();
    fs.unlinkSync(path.join(f.exportDir, "posts/a/index.txt"));
    await expect(validateExportProjection(f)).rejects.toThrow();
    f.write("posts/a/index.txt", "rsc");
    f.write("blog/draft/index.txt", "draft rsc");
    await expect(validateExportProjection(f)).rejects.toThrow();
  });
});
