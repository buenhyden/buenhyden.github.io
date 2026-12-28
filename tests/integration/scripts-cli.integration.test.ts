import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { afterEach, describe, expect, it } from "vitest";
import {
  compareExportTrees,
  publicIdentity,
} from "../../scripts/validate/export/compare-export-trees.mjs";

const tempDirs: string[] = [];

function makeTempDir(prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe("compare-export-trees.mjs", () => {
  it("treats two static export trees as equivalent when only volatile head meta or _next chunks differ", () => {
    const first = makeTempDir("export-a-");
    const second = makeTempDir("export-b-");

    const baseHtml = (sha: string, chunk: string) =>
      `<!doctype html><html lang="ko"><head><title>Hyun's Archive</title>` +
      `<meta name="blog-source-sha" content="${sha}" />` +
      `<meta name="description" content="Editorial notebook" />` +
      `<link rel="canonical" href="https://buenhyden.github.io/ko/" />` +
      `<script type="application/ld+json">{"@type":"WebSite"}</script>` +
      `<script src="/_next/static/chunks/${chunk}.js"></script></head><body>OK</body></html>`;

    fs.mkdirSync(path.join(first, "_next/static/chunks"), { recursive: true });
    fs.mkdirSync(path.join(second, "_next/static/chunks"), { recursive: true });
    fs.writeFileSync(
      path.join(first, "index.html"),
      baseHtml("aaa111", "chunk-a"),
    );
    fs.writeFileSync(
      path.join(second, "index.html"),
      baseHtml("bbb222", "chunk-b"),
    );
    fs.writeFileSync(
      path.join(first, "robots.txt"),
      "User-agent: *\nAllow: /\n",
    );
    fs.writeFileSync(
      path.join(second, "robots.txt"),
      "User-agent: *\nAllow: /\n",
    );

    const result = compareExportTrees(first, second);
    expect(result.violations).toEqual([]);
    expect(result.compared).toBe(2);
    expect(publicIdentity(baseHtml("aaa111", "chunk-a"))).toBe(
      publicIdentity(baseHtml("bbb222", "chunk-b")),
    );
  });

  it("reports violations when canonical or JSON-LD public identity differs", () => {
    const first = makeTempDir("export-diff-a-");
    const second = makeTempDir("export-diff-b-");

    fs.writeFileSync(
      path.join(first, "index.html"),
      `<html><head><title>A</title><link rel="canonical" href="https://buenhyden.github.io/ko/" /></head></html>`,
    );
    fs.writeFileSync(
      path.join(second, "index.html"),
      `<html><head><title>B</title><link rel="canonical" href="https://buenhyden.github.io/en/" /></head></html>`,
    );

    const result = compareExportTrees(first, second);
    expect(result.violations).toContain("public identity differs: index.html");
  });
});

describe("validate-structure.mjs CLI", () => {
  it("passes on canonical storage roots and fails when retired folders hold files", () => {
    const validContent = makeTempDir("content-valid-");
    fs.mkdirSync(path.join(validContent, "entries"), { recursive: true });
    fs.mkdirSync(path.join(validContent, "topics"), { recursive: true });
    fs.mkdirSync(path.join(validContent, "pages"), { recursive: true });

    const out = execFileSync(
      process.execPath,
      [
        path.resolve("scripts/validate/content/validate-structure.mjs"),
        validContent,
      ],
      { encoding: "utf8" },
    );
    expect(out).toContain("PASSED");

    const invalidContent = makeTempDir("content-invalid-");
    fs.mkdirSync(path.join(invalidContent, "collections"), { recursive: true });
    fs.writeFileSync(
      path.join(invalidContent, "collections", "legacy.md"),
      "# legacy",
    );

    expect(() =>
      execFileSync(
        process.execPath,
        [
          path.resolve("scripts/validate/content/validate-structure.mjs"),
          invalidContent,
        ],
        { encoding: "utf8", stdio: "pipe" },
      ),
    ).toThrow();
  });
});

describe("verify-static-export.mjs CLI", () => {
  it("reports broken links and files the deployment refuses", () => {
    const badOut = makeTempDir("bad-export-");
    fs.writeFileSync(
      path.join(badOut, "index.html"),
      `<!doctype html><html><body><a href="/ko/missing-page/">Broken</a></body></html>`,
    );

    fs.writeFileSync(path.join(badOut, "note.md"), "# Note");
    fs.mkdirSync(path.join(badOut, "content"));
    fs.writeFileSync(path.join(badOut, "content", "x.json"), "{}");
    fs.writeFileSync(path.join(badOut, "site.key"), "");
    fs.writeFileSync(path.join(badOut, "site.pem"), "");
    fs.mkdirSync(path.join(badOut, ".github"));

    const audit = spawnSync(
      process.execPath,
      [
        path.resolve("scripts/audit/verify-static-export.mjs"),
        "--out-dir",
        badOut,
      ],
      { encoding: "utf8" },
    );
    expect(audit.status).not.toBe(0);
    expect(audit.stdout + audit.stderr).toContain(
      "Markdown source found in static export: note.md",
    );
    expect(audit.stdout + audit.stderr).toContain("/ko/missing-page/");
    for (const file of ["content/x.json", "site.key", "site.pem", ".github"])
      expect(audit.stdout + audit.stderr).toContain(
        `Forbidden artifact found in static export: ${file}`,
      );
  });

  it("reports an entry whose title and body need JavaScript", () => {
    const outDir = makeTempDir("entry-export-");
    const text = `<h1>Title</h1><div class="ds-prose"><p>Body</p></div>`;
    const pages = {
      served: text,
      "script-only": `<script>const page = '${text}';</script>`,
      empty: `<h1><span> </span></h1><div class="ds-prose"><p></p></div>`,
      parked: `<div hidden id="S:0">${text}</div>`,
      "list-only": `<h1>Title</h1><div class="ds-prose"><div></div><ul><li>Item</li></ul></div>`,
    };
    for (const [slug, body] of Object.entries(pages)) {
      const dir = path.join(outDir, "ko", "entries", slug);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(
        path.join(dir, "index.html"),
        `<!doctype html><html lang="ko"><head><link rel="alternate" hrefLang="ko" href="https://buenhyden.github.io/ko/entries/${slug}/"/></head><body>${body}<footer><p>Footer</p></footer></body></html>`,
      );
    }

    const audit = spawnSync(
      process.execPath,
      [
        path.resolve("scripts/audit/verify-static-export.mjs"),
        "--out-dir",
        outDir,
      ],
      { encoding: "utf8" },
    );
    for (const slug of ["script-only", "empty", "parked"]) {
      const file = `ko/entries/${slug}/index.html`;
      expect(audit.stderr).toContain(
        `Entry must serve one h1 in its static HTML, found 0: ${file}`,
      );
      expect(audit.stderr).toContain(
        `Entry body is missing from its static HTML: ${file}`,
      );
    }
    expect(audit.stderr).not.toContain("ko/entries/served/");
    expect(audit.stderr).not.toContain("ko/entries/list-only/");
  });

  it("reports hreflang links that do not match the languages of a page", () => {
    const outDir = makeTempDir("hreflang-export-");
    const pages = {
      "ko/both": ["ko", "en"],
      "en/both": ["ko", "en"],
      "ko/only": ["ko"],
      "ko/invented": ["ko", "en"],
      "ko/forgotten": ["ko"],
      "en/forgotten": ["ko", "en"],
      "ko/misdirected": ["ko"],
      "ko/pages/about-projects/old": [],
      "ko/pages/about-projects/linked": ["ko"],
      ".": ["ko"],
    };
    for (const [page, langs] of Object.entries(pages)) {
      const [locale, ...rest] = page.split("/");
      const route =
        page === "ko/misdirected" ? "elsewhere/" : `${rest.join("/")}/`;
      const links = langs.map(
        (lang) =>
          `<link rel="alternate" hrefLang="${lang}" href="https://buenhyden.github.io/${lang}/${route}"/>`,
      );
      fs.mkdirSync(path.join(outDir, page), { recursive: true });
      fs.writeFileSync(
        path.join(outDir, page, "index.html"),
        `<!doctype html><html lang="${locale}"><head>${links.join("")}</head></html>`,
      );
    }

    const audit = spawnSync(
      process.execPath,
      [
        path.resolve("scripts/audit/verify-static-export.mjs"),
        "--out-dir",
        outDir,
      ],
      { encoding: "utf8" },
    );
    const wrong = [...audit.stderr.matchAll(/Wrong hreflang links in (\S+):/g)];
    expect(wrong.map(([, file]) => file).sort()).toEqual([
      "index.html",
      "ko/forgotten/index.html",
      "ko/invented/index.html",
      "ko/misdirected/index.html",
      "ko/pages/about-projects/linked/index.html",
    ]);
  });
});

describe("install-husky.mjs CLI", () => {
  it("exits 0 immediately when HUSKY=0 is set (CI-safe bypass)", () => {
    const out = execFileSync(
      process.execPath,
      [path.resolve("scripts/ops/install-husky.mjs")],
      {
        encoding: "utf8",
        env: { ...process.env, HUSKY: "0" },
      },
    );
    expect(out).toBe("");
  });
});
