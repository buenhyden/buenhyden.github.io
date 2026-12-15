// CNT-04 public-input rules for content files (R1 location, R2 image alt text,
// R3 media rights). Field meanings live in
// 00_System/Contracts/Metadata/Field-Registry.md.
import path from "node:path";
import { createRequire } from "node:module";

import { WEB_ROOT } from "../workspace/repository-layout.mjs";
import { assertAuthoredImageSource } from "./authored-image-policy.mjs";

const require = createRequire(path.join(WEB_ROOT, "package.json"));
// The renderer's Markdown pipeline loads on first use, so importing these rules
// does not require the web package.
let markdown = null;
function markdownPipeline() {
  markdown ??= {
    unified: require("unified").unified,
    remarkRehype: require("remark-rehype").default,
    prepareAuthoredMarkdownAst: require(path.join(WEB_ROOT, "src/lib/markdown/authored-ast.ts"))
      .prepareAuthoredMarkdownAst,
  };
  return markdown;
}

export const DECORATIVE_ALT = "decorative";
export const MEDIA_ORIGINS = ["own", "ai-generated", "licensed", "public-domain"];
const GEO_MAX_DECIMALS = 3;
const LICENSE_ID_RE = /^[A-Za-z0-9][A-Za-z0-9.+-]*$/u;

function decimals(value) {
  const text = String(value);
  if (/e/iu.test(text)) return Infinity;
  return text.split(".")[1]?.length ?? 0;
}

function locationFindings(data) {
  const findings = [];
  // LOC-01=B/LOC-02=A: a place needs no opt-in; an authored false still withholds it.
  if (data.location_public !== undefined && typeof data.location_public !== "boolean") {
    findings.push("location_public must be a boolean");
  }
  if (data.geo_precision !== undefined && data.geo_precision !== "exact") {
    findings.push('geo_precision must be "exact" when present');
  }
  if (data.geo && typeof data.geo === "object" && data.geo_precision !== "exact") {
    for (const axis of ["latitude", "longitude"]) {
      if (typeof data.geo[axis] === "number" && decimals(data.geo[axis]) > GEO_MAX_DECIMALS) {
        findings.push(
          `geo.${axis} keeps at most ${GEO_MAX_DECIMALS} decimals unless geo_precision: exact`,
        );
      }
    }
  }
  return findings;
}

/** Images from the same prepared grammar and HTML projection as the renderer. */
export function bodyImages(body) {
  const { unified, remarkRehype, prepareAuthoredMarkdownAst } = markdownPipeline();
  const tree = unified().use(remarkRehype, { allowDangerousHtml: false })
    .runSync(prepareAuthoredMarkdownAst(String(body ?? "")));
  const images = [];
  function visit(node) {
    if (node.type === "element" && node.tagName === "img") {
      images.push({
        src: assertAuthoredImageSource(node.properties.src),
        alt: typeof node.properties.alt === "string" ? node.properties.alt : "",
      });
    }
    for (const child of node.children ?? []) visit(child);
  }
  visit(tree);
  return images;
}

function isFileNameAlt(alt, src) {
  if (/^data:/iu.test(src)) return false;
  const name = decodeURIComponent(src.split(/[?#]/u)[0].split("/").pop() ?? "").toLowerCase();
  const value = alt.trim().toLowerCase();
  return value === name || value === name.replace(/\.[^.]+$/u, "");
}

function altFindings(data, images) {
  const findings = [];
  for (const { src, alt } of images) {
    if (alt.trim() === "") {
      findings.push(`image ${src} needs alt text (use "${DECORATIVE_ALT}" for a decorative image)`);
    } else if (alt.trim() !== DECORATIVE_ALT && isFileNameAlt(alt, src)) {
      findings.push(`image ${src} alt text must describe the image, not repeat its file name`);
    }
  }
  if (
    data.thumbnail_alt !== undefined &&
    (typeof data.thumbnail_alt !== "string" || data.thumbnail_alt.trim() === "")
  ) {
    findings.push("thumbnail_alt must be a non-empty string when present");
  }
  return findings;
}

const normalizeSrc = (src) => {
  const value = String(src).trim();
  if (/^data:/iu.test(value)) return value;
  if (/^https?:\/\//iu.test(value) || value.startsWith("//")) {
    const relative = value.startsWith("//");
    const url = new URL(value, relative ? "https://image.invalid" : undefined).href
      .replace(/%[a-f0-9]{2}/giu, escape => escape.toUpperCase());
    return relative ? url.slice("https:".length) : url;
  }
  try {
    return decodeURIComponent(value).replace(/^\.\//u, "");
  } catch {
    return value.replace(/^\.\//u, "");
  }
};
// Site-root paths are shared site images; their rights live in images/README.md.
const isSharedSiteImage = (src) => {
  const value = normalizeSrc(src);
  return value.startsWith("/") && !value.startsWith("//");
};

function mediaFindings(data, images) {
  const findings = [];
  const listed = new Set();
  if (data.media !== undefined) {
    if (!Array.isArray(data.media)) return ["media must be a list"];
    for (const [index, item] of data.media.entries()) {
      const label = `media[${index}]`;
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        findings.push(`${label} must be a mapping`);
        continue;
      }
      if (typeof item.src !== "string" || item.src.trim() === "") {
        findings.push(`${label}.src is required`);
      } else if (listed.has(normalizeSrc(item.src))) {
        findings.push(`${label}.src ${item.src} is listed twice`);
      } else {
        listed.add(normalizeSrc(item.src));
      }
      if (!MEDIA_ORIGINS.includes(item.origin)) {
        findings.push(`${label}.origin must be one of ${MEDIA_ORIGINS.join(", ")}`);
      } else if (item.origin === "licensed") {
        if (typeof item.author !== "string" || item.author.trim() === "")
          findings.push(`${label} is licensed and needs author`);
        if (typeof item.source_url !== "string" || !/^https?:\/\/\S+$/u.test(item.source_url))
          findings.push(`${label} is licensed and needs an http(s) source_url`);
        if (typeof item.license !== "string" || !LICENSE_ID_RE.test(item.license))
          findings.push(`${label} is licensed and needs an SPDX or CC license id`);
      }
    }
  }
  const sources = images.map(({ src }) => src);
  if (typeof data.thumbnail === "string" && data.thumbnail.trim()) sources.push(data.thumbnail);
  for (const src of new Set(sources.map(normalizeSrc))) {
    if (!isSharedSiteImage(src) && !listed.has(src)) {
      findings.push(`image ${src} needs a media entry with its origin`);
    }
  }
  return findings;
}

/** R1-R3 findings for a published (`draft: false`) file; drafts are not checked. */
export function publicInputFindings({ data, body }) {
  if (data?.draft !== false) return [];
  const location = locationFindings(data);
  let images;
  try {
    images = bodyImages(body);
    if (typeof data.thumbnail === "string" && data.thumbnail.trim())
      assertAuthoredImageSource(data.thumbnail);
    if (Array.isArray(data.media)) {
      for (const item of data.media) {
        if (typeof item?.src === "string" && item.src.trim())
          assertAuthoredImageSource(item.src);
      }
    }
  } catch {
    return [...location, "authored image references cannot be safely parsed"];
  }
  return [...location, ...altFindings(data, images), ...mediaFindings(data, images)];
}
