import path from "node:path";
import { parse, parseFragment } from "parse5";
import { assertSafeAssetPath } from "../../build/asset-copy-path.mjs";
import { readExportFile } from "./export-file.mjs";
import { assertAuthoredImageSource } from "../../lib/content/authored-image-policy.mjs";

function descendants(node) {
  return [node, ...(node.childNodes ?? []).flatMap(descendants)];
}

function attribute(node, name) {
  return node.attrs?.find((item) => item.name === name)?.value;
}

const readFile = readExportFile;

function contained(root, candidate) {
  const relative = path.relative(root, candidate);
  return (
    relative !== ".." &&
    !relative.startsWith(`..${path.sep}`) &&
    !path.isAbsolute(relative)
  );
}

function routeFile(root, route, name) {
  if (
    typeof route !== "string" ||
    !route.startsWith("/") ||
    !route.endsWith("/") ||
    route.includes("\\") ||
    route.includes("?")
  )
    throw new TypeError("Invalid route.");
  const segments = route.split("/").filter(Boolean);
  if (segments.some((segment) => segment === "." || segment === ".."))
    throw new TypeError("Invalid route.");
  const file = path.join(root, ...segments, name);
  if (!contained(root, file)) throw new TypeError("Invalid output path.");
  return file;
}

async function exists(file) {
  try {
    await readFile(file);
    return true;
  } catch (error) {
    if (error.code === "ENOENT") return false;
    throw error;
  }
}

function sitemapUrls(xml) {
  // Accept the current generator's urlset format only; reject malformed XML
  // instead of silently treating a parser recovery as an empty sitemap.
  const body = xml.replace(/^\s*<\?xml\s+[^?]*\?>\s*/u, "");
  const wrapper = body.match(
    /^<urlset\s+xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">([\s\S]*)<\/urlset>\s*$/u,
  );
  if (!wrapper) throw new TypeError("Invalid sitemap.");
  const urls = [];
  const remainder = wrapper[1].replace(
    /<url>([\s\S]*?)<\/url>/gu,
    (_, entry) => {
      const values = [];
      const unparsed = entry.replace(
        /<(loc|lastmod|changefreq|priority)>([^<>]*)<\/\1>/gu,
        (_whole, name, value) => {
          if (name === "loc") values.push(value);
          return "";
        },
      );
      if (unparsed.trim() || values.length !== 1)
        throw new TypeError("Invalid sitemap entry.");
      const text = parseFragment(values[0]);
      const decoded = text.childNodes?.map((node) => node.value ?? "").join("");
      if (!decoded) throw new TypeError("Invalid sitemap URL.");
      urls.push(decoded);
      return "";
    },
  );
  if (remainder.trim() || urls.length === 0)
    throw new TypeError("Invalid sitemap entries.");
  return urls;
}

function checkedUrl(value, base, origin) {
  if (typeof value !== "string" || !value)
    throw new TypeError("Missing public URL.");
  let url;
  try {
    url = new URL(value, base);
  } catch {
    throw new TypeError("Invalid public URL.");
  }
  if (
    url.origin !== origin ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  )
    throw new TypeError("Unexpected public URL.");
  return url;
}

// HTML srcset URL tokens end at ASCII whitespace, not every comma: the
// comma inside a data URI belongs to the URL. Descriptors end at commas.
function srcsetCandidates(value) {
  const candidates = [];
  const space = (character) => /[\t\n\f\r ]/u.test(character);
  let index = 0;
  while (index < value.length) {
    while (
      index < value.length &&
      (space(value[index]) || value[index] === ",")
    )
      index += 1;
    if (index === value.length) break;
    const start = index;
    while (index < value.length && !space(value[index])) index += 1;
    let url = value.slice(start, index);
    const endsWithComma = url.endsWith(",");
    if (endsWithComma) url = url.replace(/,+$/u, "");
    const descriptors = [];
    if (!endsWithComma) {
      while (index < value.length) {
        while (index < value.length && space(value[index])) index += 1;
        if (index >= value.length || value[index] === ",") {
          index += 1;
          break;
        }
        const begin = index;
        while (
          index < value.length &&
          !space(value[index]) &&
          value[index] !== ","
        )
          index += 1;
        descriptors.push(value.slice(begin, index));
      }
    }
    if (!url) throw new TypeError("Invalid image srcset.");
    let width = false;
    let height = false;
    let density = false;
    for (const descriptor of descriptors) {
      const dimension = /^(\d+)([wh])$/u.exec(descriptor);
      const scale = /^(-?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?)x$/u.exec(
        descriptor,
      );
      if (dimension && Number(dimension[1]) > 0 && !density) {
        if (dimension[2] === "w" && !width) width = true;
        else if (dimension[2] === "h" && !height) height = true;
        else throw new TypeError("Invalid image srcset descriptor.");
      } else if (
        scale &&
        Number.isFinite(Number(scale[1])) &&
        Number(scale[1]) >= 0 &&
        !width &&
        !height &&
        !density
      )
        density = true;
      else throw new TypeError("Invalid image srcset descriptor.");
    }
    if (height && !width)
      throw new TypeError("Invalid image srcset descriptor.");
    candidates.push(url);
  }
  if (!candidates.length) throw new TypeError("Invalid image srcset.");
  return candidates;
}

/**
 * Check selected authored routes against sitemap, canonical and alternates.
 * `expectations` must come from the separate current-source oracle; this
 * function does not authenticate the expected source set or assets' rights.
 */
export async function validateExportProjection({
  exportDir,
  expectations,
  expectedOrigin,
}) {
  if (!Array.isArray(expectations) || expectations.length === 0)
    throw new TypeError("Missing source expectations.");
  const root = path.resolve(exportDir);
  assertSafeAssetPath(root, true);
  const source = new Map();
  const groups = new Map();
  for (const entry of expectations) {
    if (
      !entry ||
      typeof entry.route !== "string" ||
      typeof entry.identity !== "string" ||
      !entry.identity ||
      !["ko", "en"].includes(entry.locale) ||
      typeof entry.selected !== "boolean" ||
      typeof entry.bucket !== "boolean" ||
      source.has(entry.route)
    )
      throw new TypeError("Invalid source expectation.");
    routeFile(root, entry.route, "index.html");
    source.set(entry.route, entry);
    if (entry.selected && !entry.bucket) {
      const group = groups.get(entry.identity) ?? new Map();
      if (group.has(entry.locale))
        throw new TypeError("Duplicate source locale.");
      group.set(entry.locale, entry.route);
      groups.set(entry.identity, group);
    }
  }
  const urls = sitemapUrls(
    (await readFile(path.join(root, "sitemap.xml"))).toString("utf8"),
  );
  const first = new URL(urls[0]);
  if (!["http:", "https:"].includes(first.protocol))
    throw new TypeError("Invalid sitemap origin.");
  const origin = first.origin;
  if (
    typeof expectedOrigin !== "string" ||
    new URL(expectedOrigin).origin !== origin
  )
    throw new TypeError("Sitemap origin differs from profile configuration.");
  const sitemap = new Set();
  for (const raw of urls) {
    try {
      new URL(raw);
    } catch {
      throw new TypeError("Sitemap URL must be absolute.");
    }
    const url = checkedUrl(raw, origin, origin);
    if (!url.pathname.endsWith("/") || sitemap.has(url.pathname))
      throw new TypeError("Duplicate or invalid sitemap route.");
    sitemap.add(url.pathname);
  }
  for (const entry of source.values()) {
    if (entry.selected && !entry.bucket && !sitemap.has(entry.route))
      throw new TypeError("Selected route missing from sitemap.");
    if ((!entry.selected || entry.bucket) && sitemap.has(entry.route))
      throw new TypeError("Excluded route present in sitemap.");
  }
  const pages = new Map();
  let imageReferences = 0;
  for (const route of sitemap) {
    const html = (
      await readFile(routeFile(root, route, "index.html"))
    ).toString("utf8");
    const nodes = descendants(parse(html));
    const links = nodes.filter((node) => node.nodeName === "link");
    const canonical = links.filter(
      (node) => attribute(node, "rel") === "canonical",
    );
    if (
      canonical.length !== 1 ||
      checkedUrl(attribute(canonical[0], "href"), origin, origin).pathname !==
        route
    )
      throw new TypeError("Canonical mismatch.");
    const alternates = new Map();
    for (const link of links.filter(
      (node) =>
        attribute(node, "rel") === "alternate" && attribute(node, "hreflang"),
    )) {
      const locale = attribute(link, "hreflang");
      if (!["ko", "en"].includes(locale) || alternates.has(locale))
        throw new TypeError("Invalid alternate locale.");
      const target = checkedUrl(
        attribute(link, "href"),
        origin,
        origin,
      ).pathname;
      if (!sitemap.has(target))
        throw new TypeError("Alternate target is not exported.");
      alternates.set(locale, target);
    }
    pages.set(route, alternates);
    for (const node of nodes) {
      const refs = [];
      if (node.nodeName === "img") {
        const src = attribute(node, "src");
        if (src) refs.push(src);
      }
      if (node.nodeName === "img" || node.nodeName === "source") {
        const srcset = attribute(node, "srcset");
        if (srcset !== undefined) refs.push(...srcsetCandidates(srcset));
      }
      if (
        node.nodeName === "meta" &&
        attribute(node, "property") === "og:image"
      ) {
        const src = attribute(node, "content");
        if (src) refs.push(src);
      }
      for (const ref of refs) {
        assertAuthoredImageSource(ref);
        if (/^data:/iu.test(ref)) continue;
        let url;
        try {
          url = new URL(ref, `${origin}${route}`);
        } catch {
          throw new TypeError("Invalid image reference.");
        }
        if (url.origin !== origin) continue;
        const decoded = decodeURIComponent(url.pathname);
        const file = path.resolve(root, `.${decoded}`);
        if (!contained(root, file)) throw new TypeError("Invalid image path.");
        await readFile(file);
        imageReferences += 1;
      }
    }
  }
  for (const [route, alternates] of pages) {
    for (const target of alternates.values()) {
      if (![...(pages.get(target)?.values() ?? [])].includes(route))
        throw new TypeError("Non-reciprocal alternates.");
    }
  }
  for (const entry of source.values()) {
    if (!entry.selected || entry.bucket) continue;
    const group = groups.get(entry.identity);
    const actual = pages.get(entry.route);
    if (
      group.size > 1 &&
      (actual.size !== group.size ||
        [...group].some(([lang, route]) => actual.get(lang) !== route))
    )
      throw new TypeError("Source translation mismatch.");
    if (group.size === 1 && actual.size > 0)
      throw new TypeError("Single-language source has alternates.");
    if (!(await exists(routeFile(root, entry.route, "index.txt"))))
      throw new TypeError("Missing source RSC file.");
  }
  for (const entry of source.values()) {
    if (
      (entry.bucket || !entry.selected) &&
      (await exists(routeFile(root, entry.route, "index.txt")))
    )
      throw new TypeError("Excluded source RSC file.");
  }
  return {
    sitemapCount: sitemap.size,
    selectedSourceCount: [...source.values()].filter(
      (entry) => entry.selected && !entry.bucket,
    ).length,
    imageReferences,
    scope:
      "sitemap-source-canonical-alternate-rsc-presence-html-image-existence",
    limitations: [
      "rsc-content",
      "asset-rights",
      "asset-completeness",
      "app-route-exhaustiveness",
    ],
  };
}
