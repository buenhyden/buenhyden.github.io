import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, expect, it } from "vitest";
import sharp from "sharp";
import { attachSearchMedia } from "../../../scripts/build/generate-search-index.mjs";
import { createSearchEngine } from "@/lib/search/search-engine";

const roots: string[] = [];
it("rejects hard-linked delivered media before decoding it", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "search-media-link-"));
  roots.push(root);
  const publicRoot = path.join(root, "public");
  fs.mkdirSync(path.join(publicRoot, "images"), { recursive: true });
  const donor = path.join(root, "donor.webp");
  await sharp({
    create: { width: 2, height: 2, channels: 3, background: "red" },
  })
    .webp()
    .toFile(donor);
  fs.linkSync(donor, path.join(publicRoot, "images", "authored.webp"));
  const entry = { urlPath: "/blog/a/", lang: "ko" };
  const routes = {
    [entry.urlPath]: {
      ...entry,
      routePath: entry.urlPath,
      meta: { thumbnail: "/images/authored.webp" },
    },
  };
  await expect(
    attachSearchMedia([entry], routes, { publicRoot, mediaRecords: [] }),
  ).rejects.toThrow();
});
afterEach(() => {
  for (const root of roots.splice(0))
    fs.rmSync(root, { recursive: true, force: true });
});
it("carries one inspected representative in the same locale and canonical result, without private registration fields", async () => {
  const publicRoot = fs.mkdtempSync(path.join(os.tmpdir(), "search-media-"));
  roots.push(publicRoot);
  fs.mkdirSync(path.join(publicRoot, "images/common"), { recursive: true });
  await sharp({
    create: { width: 48, height: 32, channels: 3, background: "beige" },
  })
    .webp()
    .toFile(path.join(publicRoot, "images/common/essay.webp"));
  const record = {
    src: "/images/common/essay.webp",
    width: 48,
    height: 32,
    alt: "",
    semanticRole: "decorative",
    registration: {
      scope: {
        surface: "search",
        kind: "form",
        key: "essay",
        locales: ["en", "ko"],
      },
      rightsRef: "private-rights",
      sourceSha256: "a".repeat(64),
    },
  };
  const entries = ["ko", "en"].map((lang) => ({
    title: "Alpha",
    urlPath: `/${lang}/blog/alpha/`,
    lang,
    section: "blog",
    contentKind: "essay",
  }));
  const routes = Object.fromEntries(
    entries.map((entry) => [
      entry.urlPath,
      { routePath: entry.urlPath, lang: entry.lang, meta: { title: "Alpha" } },
    ]),
  );
  const output = await attachSearchMedia(entries, routes, {
    publicRoot,
    mediaRecords: [record],
  });
  expect(output.every((entry) => entry.thumbnail?.src === record.src)).toBe(
    true,
  );
  expect(JSON.stringify(output)).not.toMatch(
    /registration|private-rights|sourceSha256|sourceIdentity/,
  );
  const engine = await createSearchEngine(output);
  expect(engine.search("alpha", { language: "ko" })[0].thumbnail).toEqual(
    output[0].thumbnail,
  );
  expect(engine.search("alpha", { language: "en" })[0].thumbnail).toEqual(
    output[1].thumbnail,
  );
  await sharp({
    create: { width: 80, height: 40, channels: 3, background: "blue" },
  })
    .webp()
    .toFile(path.join(publicRoot, "images/authored.webp"));
  const authoredRoutes = {
    ...routes,
    [entries[0].urlPath]: {
      ...routes[entries[0].urlPath],
      meta: {
        thumbnail: "/images/authored.webp",
        thumbnail_alt: "Authored notebook",
      },
    },
  };
  const authored = await attachSearchMedia(entries, authoredRoutes, {
    publicRoot,
    mediaRecords: [record],
  });
  expect(authored[0].thumbnail).toMatchObject({
    src: "/images/authored.webp",
    width: 80,
    height: 40,
    alt: "Authored notebook",
    semanticRole: "informative",
    origin: "authored",
  });
  expect(authored[1].thumbnail).toEqual(output[1].thumbnail);
  await expect(
    attachSearchMedia(entries, routes, { publicRoot, mediaRecords: [] }),
  ).rejects.toThrow(/representative/);
  await expect(
    attachSearchMedia(
      entries.map(({ contentKind: _kind, ...entry }) => entry),
      routes,
      { publicRoot, mediaRecords: [] },
    ),
  ).rejects.toThrow(/representative/);
  await expect(
    attachSearchMedia([...entries, entries[0]], routes, {
      publicRoot,
      mediaRecords: [record],
    }),
  ).rejects.toThrow(/duplicate/i);
  await expect(
    attachSearchMedia(entries, {}, { publicRoot, mediaRecords: [record] }),
  ).rejects.toThrow(/identity/i);
  const explicit = {
    ...routes,
    [entries[0].urlPath]: {
      ...routes[entries[0].urlPath],
      meta: { thumbnail: "/images/missing.webp" },
    },
  };
  await expect(
    attachSearchMedia(entries, explicit, {
      publicRoot,
      mediaRecords: [record],
    }),
  ).rejects.toThrow();
  fs.unlinkSync(path.join(publicRoot, "images/common/essay.webp"));
  await expect(
    attachSearchMedia(entries, routes, { publicRoot, mediaRecords: [record] }),
  ).rejects.toThrow();
});
