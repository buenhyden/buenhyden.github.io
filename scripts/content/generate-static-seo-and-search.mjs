#!/usr/bin/env node
/**
 * Prebuild Pure Static SEO, Feeds & Bilingual Search Index Generator
 * (`scripts/content/generate-static-seo-and-search.mjs`).
 *
 * Emits pure static files into `public/` (copied verbatim into `./out/` by `next build`
 * with `output: 'export'` and `trailingSlash: true`, avoiding any dynamic `route.ts`
 * folder collisions):
 *   - `public/search-index.ko.json` & `public/search-index.en.json`
 *   - `public/rss.ko.xml`, `public/rss.en.xml`, `public/feed.xml`
 *   - `public/sitemap.xml`
 *   - `public/robots.txt`
 *   - `public/.nojekyll`
 *   - Copies `root-files/{ads.txt,googlee06938ebbfcbac49.html}` into `public/`
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildStaticSearchIndex,
  hasTranslatedCounterpart,
  loadAllContent,
} from "../../src/lib/content-loader.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..", "..");
const PUBLIC_DIR = path.join(REPO_ROOT, "public");
const ROOT_FILES_DIR = path.join(REPO_ROOT, "root-files");
const SITE_ORIGIN = "https://buenhyden.github.io";

function escapeXml(raw) {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

// A time without a zone is UTC, so every computer writes the same files. Any
// other form gives no date: `new Date` would read it in the computer's zone.
const DATE_FORM =
  /^(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)(Z|[+-]\d{2}:\d{2})?)?$/u;

function parseDate(dateStr) {
  const [, day, time = "00:00", zone = "Z"] = DATE_FORM.exec(dateStr ?? "") ?? [];
  const parsed = new Date(`${day}T${time}${zone}`);
  if (Number.isNaN(parsed.getTime())) return null;
  // `new Date` moves 30 February to March.
  return new Date(`${day}T00:00Z`).toISOString().startsWith(day) ? parsed : null;
}

export function toRfc2822(dateStr) {
  return parseDate(dateStr)?.toUTCString() ?? "";
}

export function toIsoDate(dateStr) {
  return parseDate(dateStr)?.toISOString().slice(0, 10) ?? "";
}

export function buildRssXml(bundle, feedFilename) {
  const isEn = bundle.locale === "en";
  const channelTitle = isEn
    ? "buenhyden · The Greatest Risk is Comfort"
    : "buenhyden · 안주하지 않는 학습과 일상의 기록";
  const channelDesc = isEn
    ? "Personal editorial archive covering software systems, AI agents, learning notes, and everyday reflections."
    : "백엔드·플랫폼·DevOps 엔지니어의 기술 기록, 학습 노트, 일상의 소회와 프로젝트 아카이브.";
  const channelLink = `${SITE_ORIGIN}/${bundle.locale}/`;
  const selfLink = `${SITE_ORIGIN}/${feedFilename}`;
  const languageTag = isEn ? "en-US" : "ko-KR";

  const dateNode = (indent, tag, dateStr) => {
    const date = toRfc2822(dateStr);
    return date ? [`${indent}<${tag}>${date}</${tag}>`] : [];
  };

  const itemsXml = bundle.entries
    .filter((entry) => entry.locale === bundle.locale)
    .map((entry) => {
      const link = `${SITE_ORIGIN}${entry.url}`;
      const categories = [entry.topic, ...entry.tags]
        .filter(Boolean)
        .map((cat) => `      <category>${escapeXml(cat)}</category>`)
        .join("\n");
      return [
        "    <item>",
        `      <title>${escapeXml(entry.title)}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        ...dateNode("      ", "pubDate", entry.date),
        `      <description>${escapeXml(entry.description)}</description>`,
        categories,
        "    </item>",
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n");

  const latestDate = bundle.entries[0]?.date;

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    `    <title>${escapeXml(channelTitle)}</title>`,
    `    <link>${escapeXml(channelLink)}</link>`,
    `    <atom:link href="${escapeXml(selfLink)}" rel="self" type="application/rss+xml" />`,
    `    <description>${escapeXml(channelDesc)}</description>`,
    `    <language>${languageTag}</language>`,
    ...dateNode("    ", "lastBuildDate", latestDate),
    itemsXml,
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");
}

function buildSitemapXml({ ko, en }) {
  /** @type {Array<{ loc: string; lastmod?: string; alternates?: Array<{ hreflang: string; href: string }> }>} */
  const urls = [];
  const seen = new Set();

  const pushUrl = (pathname, lastmod, alternates = []) => {
    const loc = `${SITE_ORIGIN}${pathname}`;
    if (seen.has(loc)) return;
    seen.add(loc);
    urls.push({ loc, lastmod, alternates });
  };

  // Root landing
  pushUrl("/", toIsoDate(ko.entries[0]?.date), [
    { hreflang: "ko", href: `${SITE_ORIGIN}/ko/` },
    { hreflang: "en", href: `${SITE_ORIGIN}/en/` },
    { hreflang: "x-default", href: `${SITE_ORIGIN}/` },
  ]);

  // Static bilingual top-level hubs
  const bilingualHubs = [
    { koPath: "/ko/", enPath: "/en/" },
    { koPath: "/ko/archive/", enPath: "/en/archive/" },
    { koPath: "/ko/story/", enPath: "/en/story/" },
    { koPath: "/ko/pages/about/", enPath: "/en/pages/about/" },
    { koPath: "/ko/pages/about/experiences/", enPath: "/en/pages/about/experiences/" },
    { koPath: "/ko/pages/projects/", enPath: "/en/pages/projects/" },
    { koPath: "/ko/pages/skills/", enPath: "/en/pages/skills/" },
    { koPath: "/ko/privacy/", enPath: "/en/privacy/" },
  ];

  const latestDate = toIsoDate(ko.entries[0]?.date || en.entries[0]?.date);
  for (const hub of bilingualHubs) {
    const alts = [
      { hreflang: "ko", href: `${SITE_ORIGIN}${hub.koPath}` },
      { hreflang: "en", href: `${SITE_ORIGIN}${hub.enPath}` },
    ];
    pushUrl(hub.koPath, latestDate, alts);
    pushUrl(hub.enPath, latestDate, alts);
  }

  // Entries (emit hreflang ONLY when counterpart exists)
  for (const bundle of [ko, en]) {
    for (const entry of bundle.entries) {
      const alts = [];
      if (hasTranslatedCounterpart("entry", entry.slug, "ko", REPO_ROOT)) {
        alts.push({ hreflang: "ko", href: `${SITE_ORIGIN}/ko/entries/${entry.slug}/` });
      }
      if (hasTranslatedCounterpart("entry", entry.slug, "en", REPO_ROOT)) {
        alts.push({ hreflang: "en", href: `${SITE_ORIGIN}/en/entries/${entry.slug}/` });
      }
      pushUrl(entry.url, toIsoDate(entry.date), alts);
    }

    for (const project of bundle.projects) {
      const alts = [];
      if (hasTranslatedCounterpart("project", project.slug, "ko", REPO_ROOT)) {
        alts.push({ hreflang: "ko", href: `${SITE_ORIGIN}/ko/pages/projects/${project.slug}/` });
      }
      if (hasTranslatedCounterpart("project", project.slug, "en", REPO_ROOT)) {
        alts.push({ hreflang: "en", href: `${SITE_ORIGIN}/en/pages/projects/${project.slug}/` });
      }
      pushUrl(project.url, toIsoDate(project.date), alts);
    }

    for (const skill of bundle.skills) {
      const alts = [];
      if (hasTranslatedCounterpart("skill", skill.slug, "ko", REPO_ROOT)) {
        alts.push({ hreflang: "ko", href: `${SITE_ORIGIN}/ko/pages/skills/${skill.slug}/` });
      }
      if (hasTranslatedCounterpart("skill", skill.slug, "en", REPO_ROOT)) {
        alts.push({ hreflang: "en", href: `${SITE_ORIGIN}/en/pages/skills/${skill.slug}/` });
      }
      pushUrl(skill.url, toIsoDate(skill.date), alts);
    }
  }

  const urlNodes = urls
    .map((u) => {
      const lines = [
        "  <url>",
        `    <loc>${escapeXml(u.loc)}</loc>`,
        u.lastmod ? `    <lastmod>${escapeXml(u.lastmod)}</lastmod>` : "",
        ...u.alternates.map(
          (alt) =>
            `    <xhtml:link rel="alternate" hreflang="${escapeXml(alt.hreflang)}" href="${escapeXml(alt.href)}" />`,
        ),
        "  </url>",
      ].filter(Boolean);
      return lines.join("\n");
    })
    .join("\n");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    urlNodes,
    "</urlset>",
    "",
  ].join("\n");
}

function buildRobotsTxt() {
  return [
    "User-agent: *",
    "Allow: /",
    "",
    `Sitemap: ${SITE_ORIGIN}/sitemap.xml`,
    "",
  ].join("\n");
}

export async function generateStaticSeoAndSearch() {
  fs.mkdirSync(PUBLIC_DIR, { recursive: true });
  const { ko, en } = await loadAllContent({ repoRoot: REPO_ROOT });

  // 1. Partitioned static search indexes (zero cross-language leakage)
  const koIndex = buildStaticSearchIndex(ko);
  const enIndex = buildStaticSearchIndex(en);

  for (const doc of koIndex.documents) {
    if (doc.locale !== "ko" || !doc.url.startsWith("/ko/")) {
      throw new Error(`KO search index locale violation: ${doc.id} (${doc.url})`);
    }
  }
  for (const doc of enIndex.documents) {
    if (doc.locale !== "en" || !doc.url.startsWith("/en/")) {
      throw new Error(`EN search index locale violation: ${doc.id} (${doc.url})`);
    }
  }

  fs.writeFileSync(
    path.join(PUBLIC_DIR, "search-index.ko.json"),
    `${JSON.stringify(koIndex, null, 2)}\n`,
    "utf8",
  );
  fs.writeFileSync(
    path.join(PUBLIC_DIR, "search-index.en.json"),
    `${JSON.stringify(enIndex, null, 2)}\n`,
    "utf8",
  );

  // 2. Pure static RSS feeds (`rss.ko.xml`, `rss.en.xml`, `feed.xml`)
  const rssKo = buildRssXml(ko, "rss.ko.xml");
  const rssEn = buildRssXml(en, "rss.en.xml");
  fs.writeFileSync(path.join(PUBLIC_DIR, "rss.ko.xml"), rssKo, "utf8");
  fs.writeFileSync(path.join(PUBLIC_DIR, "rss.en.xml"), rssEn, "utf8");
  fs.writeFileSync(path.join(PUBLIC_DIR, "feed.xml"), buildRssXml(ko, "feed.xml"), "utf8");

  // 3. Pure static Sitemap & Robots.txt
  const sitemapXml = buildSitemapXml({ ko, en });
  fs.writeFileSync(path.join(PUBLIC_DIR, "sitemap.xml"), sitemapXml, "utf8");
  fs.writeFileSync(path.join(PUBLIC_DIR, "robots.txt"), buildRobotsTxt(), "utf8");

  // 4. GitHub Pages `.nojekyll` marker
  fs.writeFileSync(path.join(PUBLIC_DIR, ".nojekyll"), "", "utf8");

  // 5. Copy static root verification files (`ads.txt`, Google site verification HTML)
  for (const filename of ["ads.txt", "googlee06938ebbfcbac49.html"]) {
    const src = path.join(ROOT_FILES_DIR, filename);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, path.join(PUBLIC_DIR, filename));
    }
  }

  console.log(
    `[generate-static-seo-and-search] koDocs=${koIndex.documentCount} enDocs=${enIndex.documentCount} koEntries=${ko.entries.length} enEntries=${en.entries.length}`,
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  generateStaticSeoAndSearch().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
