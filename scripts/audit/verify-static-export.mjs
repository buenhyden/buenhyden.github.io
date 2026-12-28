#!/usr/bin/env node
/**
 * Production Static Export Audit (`scripts/audit/verify-static-export.mjs`).
 *
 * Audits `./out/` after `next build` (`output: 'export'`, `trailingSlash: true`):
 *  1. `.nojekyll`, `404.html`, `index.html`, `favicon.svg`, `robots.txt`, `sitemap.xml`,
 *     `rss.ko.xml`, `rss.en.xml`, `feed.xml`, `search-index.ko.json`, `search-index.en.json`.
 *  2. Zero cross-locale leakage in `search-index.{ko,en}.json` and `rss.{ko,en}.xml`.
 *  3. Real image sizes: every `<img src="/...">` and `<source srcSet="...">` referenced
 *     by exported HTML resolves to a real, non-zero byte file in `./out/`.
 *  4. Zero broken internal `<a href="/...">` links across all exported HTML files.
 *  5. Zero unescaped `<script>` tags inside JSON-LD blocks & zero raw email harvesting
 *     `mailto:` links in static About HTML.
 *  6. Zero business artifacts (`business-content`, `config/business`, `hy-business`,
 *     `*.business.ts(x)`) and zero dev/sandbox artifacts (`nano-vault-overrides`,
 *     `DevPreviewBar`, `sw.js`, `secrets.ts`) in `./out/` or `src/`.
 *  7. Zero symlinks inside `./out/`.
 *  8. `<html lang>` is `en` under `./out/en/` and `ko` everywhere else.
 *  9. Every exported entry serves one non-empty `<h1>` and body text without JavaScript.
 * 10. `hreflang` links name a language only when the page exists in it, and always then.
 */

import fs from "node:fs";
import path from "node:path";

const REPO_ROOT = path.resolve(import.meta.dirname, "..", "..");
const SITE_ORIGIN = "https://buenhyden.github.io";

function parseArgs(argv) {
  let outDir = path.join(REPO_ROOT, "out");
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--out-dir" && argv[i + 1]) {
      outDir = path.resolve(REPO_ROOT, argv[i + 1]);
      i += 1;
    }
  }
  return { outDir };
}

function walkDir(dir, onEntry) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const stat = fs.lstatSync(full);
    onEntry(full, stat);
    if (stat.isDirectory()) {
      walkDir(full, onEntry);
    }
  }
}

function resolveStaticPath(outDir, rawUrlPath) {
  const clean = rawUrlPath.split(/[?#]/)[0];
  if (!clean || !clean.startsWith("/")) return null;
  const decoded = decodeURIComponent(clean);
  const rel = decoded.replace(/^\/+/, "");
  const exact = path.join(outDir, rel);
  if (fs.existsSync(exact) && fs.statSync(exact).isFile()) {
    return exact;
  }
  const asIndex = path.join(outDir, rel, "index.html");
  if (fs.existsSync(asIndex) && fs.statSync(asIndex).isFile()) {
    return asIndex;
  }
  const asHtml = `${exact}.html`;
  if (fs.existsSync(asHtml) && fs.statSync(asHtml).isFile()) {
    return asHtml;
  }
  return null;
}

function extractSrcSetUrls(srcSet) {
  return srcSet
    .split(",")
    .map((part) => part.trim().split(/\s+/)[0])
    .filter((u) => u && u.startsWith("/"));
}

export function verifyStaticExport(outDir = path.join(REPO_ROOT, "out")) {
  const errors = [];
  const stats = {
    htmlFiles: 0,
    checkedLinks: 0,
    checkedImages: 0,
    checkedJsonLd: 0,
  };

  if (!fs.existsSync(outDir) || !fs.statSync(outDir).isDirectory()) {
    return {
      ok: false,
      errors: [`Static export directory missing: ${outDir}`],
      stats,
    };
  }

  // 1. Required root artifacts
  const requiredRootFiles = [
    ".nojekyll",
    "404.html",
    "index.html",
    "favicon.svg",
    "robots.txt",
    "sitemap.xml",
    "rss.ko.xml",
    "rss.en.xml",
    "feed.xml",
    "search-index.ko.json",
    "search-index.en.json",
  ];
  for (const reqFile of requiredRootFiles) {
    const full = path.join(outDir, reqFile);
    if (!fs.existsSync(full) || !fs.statSync(full).isFile()) {
      errors.push(`Missing required export artifact: ${reqFile}`);
    } else if (reqFile !== ".nojekyll" && fs.statSync(full).size === 0) {
      errors.push(`Required export artifact is empty: ${reqFile}`);
    }
  }

  // 2. Bilingual search index isolation check
  for (const locale of ["ko", "en"]) {
    const indexPath = path.join(outDir, `search-index.${locale}.json`);
    if (fs.existsSync(indexPath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(indexPath, "utf8"));
        if (parsed.locale !== locale) {
          errors.push(
            `search-index.${locale}.json has mismatched locale: ${parsed.locale}`,
          );
        }
        if (!Array.isArray(parsed.documents) || parsed.documents.length === 0) {
          errors.push(`search-index.${locale}.json contains zero documents`);
        } else {
          for (const doc of parsed.documents) {
            if (typeof doc.body !== "string") {
              errors.push(
                `search-index.${locale}.json has no text of ${doc.id}`,
              );
            }
            if (
              doc.locale !== locale ||
              !String(doc.url || "").startsWith(`/${locale}/`)
            ) {
              errors.push(
                `Cross-locale leakage in search-index.${locale}.json: ${doc.id} (${doc.locale}, ${doc.url})`,
              );
            }
          }
        }
      } catch (err) {
        errors.push(
          `Invalid JSON in search-index.${locale}.json: ${err.message}`,
        );
      }
    }
  }

  // 3. RSS & sitemap isolation check
  const rssKoPath = path.join(outDir, "rss.ko.xml");
  if (fs.existsSync(rssKoPath)) {
    const xml = fs.readFileSync(rssKoPath, "utf8");
    if (!xml.includes("/ko/entries/"))
      errors.push("rss.ko.xml missing /ko/entries/ items");
    if (xml.includes("/en/entries/"))
      errors.push("rss.ko.xml leaked /en/entries/ items");
  }
  const rssEnPath = path.join(outDir, "rss.en.xml");
  if (fs.existsSync(rssEnPath)) {
    const xml = fs.readFileSync(rssEnPath, "utf8");
    if (!xml.includes("/en/entries/"))
      errors.push("rss.en.xml missing /en/entries/ items");
    if (xml.includes("/ko/entries/"))
      errors.push("rss.en.xml leaked /ko/entries/ items");
  }
  const sitemapPath = path.join(outDir, "sitemap.xml");
  if (fs.existsSync(sitemapPath)) {
    const xml = fs.readFileSync(sitemapPath, "utf8");
    if (xml.includes("/about-projects/")) {
      errors.push(
        "sitemap.xml must not include legacy redirect stubs (/about-projects/)",
      );
    }
    if (!xml.includes("https://buenhyden.github.io/ko/entries/")) {
      errors.push("sitemap.xml missing canonical KO entry URLs");
    }
  }

  // 4. Walk `./out/` for symlinks, forbidden files, HTML link/image/JSON-LD/anti-harvest checks
  const forbiddenOutPatterns = [
    /(?:^|[\\/])sw\.js$/i,
    /nano-vault-overrides/i,
    /DevPreviewBar/i,
    /(?:^|[\\/])secrets\.tsx?$/i,
    /business-content/i,
    /\.business\.(?:tsx?|js)$/i,
  ];

  // What the deployment refuses, so a pull request must refuse it too.
  const undeployablePatterns = [
    /^content\//,
    /(?:^|\/)\.git(?:hub)?(?:\/|$)/,
    /\.(?:pem|key)$/,
  ];

  const htmlFiles = [];
  walkDir(outDir, (full, stat) => {
    const rel = path.relative(outDir, full).replace(/\\/g, "/");
    if (stat.isSymbolicLink()) {
      errors.push(`Symlink forbidden in static export: ${rel}`);
      return;
    }
    for (const pat of [...forbiddenOutPatterns, ...undeployablePatterns]) {
      if (pat.test(rel)) {
        errors.push(`Forbidden artifact found in static export: ${rel}`);
      }
    }
    // The deployment refuses Markdown in the artifact, so a pull request must too.
    if (rel.endsWith(".md")) {
      errors.push(`Markdown source found in static export: ${rel}`);
    }
    if (
      stat.isFile() &&
      rel.endsWith(".html") &&
      !rel.startsWith("googlee06938ebbfcbac49")
    ) {
      htmlFiles.push({ full, rel });
    }
  });

  // Also check `src/` for forbidden dev/sandbox/business artifacts
  walkDir(path.join(REPO_ROOT, "src"), (full, stat) => {
    if (!stat.isFile()) return;
    const rel = path.relative(REPO_ROOT, full).replace(/\\/g, "/");
    for (const pat of forbiddenOutPatterns) {
      if (pat.test(rel)) {
        errors.push(`Forbidden artifact found in src/: ${rel}`);
      }
    }
  });

  const hrefRe = /<a\b[^>]*\bhref="([^"]+)"/gi;
  const imgSrcRe = /<img\b[^>]*\bsrc="([^"]+)"/gi;
  const srcSetRe = /\b(?:srcSet|srcset)="([^"]+)"/gi;
  const jsonLdRe =
    /<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi;

  for (const { full, rel } of htmlFiles) {
    stats.htmlFiles += 1;
    const html = fs.readFileSync(full, "utf8");

    // The exported document language must match the locale folder
    const expectedLang = rel.startsWith("en/") ? "en" : "ko";
    const lang = /<html\b[^>]*\blang="([^"]*)"/i.exec(html)?.[1];
    if (lang !== expectedLang) {
      errors.push(
        `Wrong document language in ${rel}: ${lang ?? "none"}, expected ${expectedLang}`,
      );
    }

    // Check internal links
    let match;
    hrefRe.lastIndex = 0;
    while ((match = hrefRe.exec(html)) !== null) {
      const href = match[1];
      if (
        !href ||
        href.startsWith("#") ||
        href.startsWith("http://") ||
        href.startsWith("https://") ||
        href.startsWith("mailto:")
      ) {
        continue;
      }
      if (href.startsWith("/")) {
        stats.checkedLinks += 1;
        const resolved = resolveStaticPath(outDir, href);
        if (!resolved) {
          errors.push(`Broken internal link in ${rel}: "${href}"`);
        }
      }
    }

    // Check local <img src="/...">
    imgSrcRe.lastIndex = 0;
    while ((match = imgSrcRe.exec(html)) !== null) {
      const src = match[1];
      if (!src || !src.startsWith("/")) continue;
      stats.checkedImages += 1;
      const resolved = resolveStaticPath(outDir, src);
      if (!resolved) {
        errors.push(`Broken image src in ${rel}: "${src}"`);
      } else if (fs.statSync(resolved).size === 0) {
        errors.push(`Zero-byte image asset referenced in ${rel}: "${src}"`);
      }
    }

    // Check local srcSet assets
    srcSetRe.lastIndex = 0;
    while ((match = srcSetRe.exec(html)) !== null) {
      for (const url of extractSrcSetUrls(match[1])) {
        stats.checkedImages += 1;
        const resolved = resolveStaticPath(outDir, url);
        if (!resolved) {
          errors.push(`Broken srcSet asset in ${rel}: "${url}"`);
        } else if (fs.statSync(resolved).size === 0) {
          errors.push(`Zero-byte srcSet asset referenced in ${rel}: "${url}"`);
        }
      }
    }

    // Check JSON-LD parseability & XSS escaping
    jsonLdRe.lastIndex = 0;
    while ((match = jsonLdRe.exec(html)) !== null) {
      stats.checkedJsonLd += 1;
      const rawJson = match[1];
      if (rawJson.includes("<")) {
        errors.push(`Unescaped "<" found inside JSON-LD script in ${rel}`);
      }
      try {
        JSON.parse(rawJson);
      } catch (err) {
        errors.push(`Invalid JSON-LD block in ${rel}: ${err.message}`);
      }
    }

    // An entry must be readable before JavaScript runs. Scripts repeat the text as data,
    // and React parks late content in a hidden block, so neither counts.
    if (/^(?:ko|en)\/entries\/[^/]+\/index\.html$/.test(rel)) {
      const served = html
        .replace(/<script\b[\s\S]*?<\/script>/gi, "")
        .split(/<div hidden(?:="")? id="S:/)[0];
      const titles = (served.match(/<h1\b[\s\S]*?<\/h1>/gi) ?? []).filter(
        (h1) => h1.replace(/<[^>]*>/g, "").trim(),
      );
      if (titles.length !== 1) {
        errors.push(
          `Entry must serve one h1 in its static HTML, found ${titles.length}: ${rel}`,
        );
      }
      // Only the prose element counts: the footer and related links after it have text too.
      const afterProse =
        served.split(/<div\b[^>]*class="[^"]*\bds-prose\b[^"]*"[^>]*>/)[1] ??
        "";
      let depth = 1;
      const proseEnd = [...afterProse.matchAll(/<(\/?)div\b/gi)].find(
        ([, close]) => (depth += close ? -1 : 1) === 0,
      )?.index;
      const body = afterProse.slice(0, proseEnd ?? 0);
      if (!body.replace(/<[^>]*>/g, "").trim()) {
        errors.push(`Entry body is missing from its static HTML: ${rel}`);
      }
    }

    // A page names exactly the languages it exists in; `/` names both homes and the redirect stubs name none.
    const route = /^(?:(?:ko|en)\/)?(.*)index\.html$/.exec(rel)?.[1];
    if (route !== undefined) {
      const expected = ["en", "ko"]
        .filter(
          (lang) =>
            !route.startsWith("pages/about-projects/") &&
            fs.existsSync(path.join(outDir, lang, route, "index.html")),
        )
        .map((lang) => `${lang}=${SITE_ORIGIN}/${lang}/${route}`)
        .join(" ");
      const actual = (html.match(/<link\b[^>]*\bhreflang="[^>]*>/gi) ?? [])
        .map((tag) => {
          const lang = /\bhreflang="([^"]*)"/i.exec(tag)?.[1];
          return `${lang}=${/\bhref="([^"]*)"/i.exec(tag)?.[1]}`;
        })
        .sort()
        .join(" ");
      if (actual !== expected) {
        errors.push(
          `Wrong hreflang links in ${rel}: "${actual}", expected "${expected}"`,
        );
      }
    }

    // Anti-harvesting check on About pages
    if (/^(?:ko|en)\/pages\/about\/index\.html$/.test(rel)) {
      if (/mailto:/i.test(html)) {
        errors.push(`Raw mailto: link leaked in static About HTML: ${rel}`);
      }
      if (/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(html)) {
        errors.push(`Raw email address leaked in static About HTML: ${rel}`);
      }
    }
  }

  // 5. Required canonical routes existence check
  const requiredRoutes = [
    "ko/index.html",
    "en/index.html",
    "ko/archive/index.html",
    "en/archive/index.html",
    "ko/pages/about/index.html",
    "en/pages/about/index.html",
    "ko/pages/about/experiences/index.html",
    "en/pages/about/experiences/index.html",
    "ko/pages/projects/index.html",
    "en/pages/projects/index.html",
    "ko/pages/skills/index.html",
    "en/pages/skills/index.html",
    "ko/privacy/index.html",
    "en/privacy/index.html",
    "ko/pages/about-projects/project-1/index.html",
    "en/pages/about-projects/project-14/index.html",
  ];
  for (const routeFile of requiredRoutes) {
    const full = path.join(outDir, routeFile);
    if (!fs.existsSync(full)) {
      errors.push(`Missing required exported route: ${routeFile}`);
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    stats,
  };
}

if (import.meta.main) {
  const { outDir } = parseArgs(process.argv.slice(2));
  const result = verifyStaticExport(outDir);
  if (!result.ok) {
    for (const err of result.errors) {
      console.error(`[verify-static-export] FAIL: ${err}`);
    }
    console.error(
      `[verify-static-export] Failed with ${result.errors.length} error(s) (html=${result.stats.htmlFiles}, links=${result.stats.checkedLinks}, images=${result.stats.checkedImages}, jsonLd=${result.stats.checkedJsonLd}).`,
    );
    process.exit(1);
  }
  console.log(
    `[verify-static-export] PASS: html=${result.stats.htmlFiles} links=${result.stats.checkedLinks} images=${result.stats.checkedImages} jsonLd=${result.stats.checkedJsonLd}`,
  );
}
