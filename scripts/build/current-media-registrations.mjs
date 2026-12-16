import path from "node:path";
import crypto from "node:crypto";
import sharp from "sharp";
import registrations from "./current-media-registrations.json" with { type: "json" };
import { IMAGES_ROOT, REPO_ROOT } from "../lib/workspace/repository-layout.mjs";
import { assertSafeAssetPath } from "./asset-copy-path.mjs";
import { readContainedAsset } from "../../src/lib/media/asset-path.ts";
import { commonSearchScopeKeys } from "../lib/media/common-search-media.mjs";

export function readMediaDictionary(
  root = REPO_ROOT,
  candidate = path.join(
    root,
    "config/content/content-classification-dictionary.json",
  ),
) {
  try {
    return JSON.parse(readContainedAsset(root, candidate).toString("utf8"));
  } catch {
    throw new Error("ERR_MEDIA_DICTIONARY_READ");
  }
}
const dictionary = readMediaDictionary();
const identityFields = [
  "sourceIdentity",
  "locale",
  "form",
  "role",
  "primaryArea",
  "domain",
  "surface",
];
const surfaces = new Set([
  "home",
  "list",
  "detail",
  "related",
  "og",
  "search",
  "taxonomy",
  "series",
]);
const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");
const local = (value) =>
  typeof value === "string" &&
  value.length > 0 &&
  !value.startsWith("/") &&
  !value.includes("..") &&
  !/[\\%?#\s:]/u.test(value);

/** This input is private build data; only the producer projects its public six fields. */
export async function inspectCurrentMediaRegistrations({
  entries = registrations,
  imagesRoot = IMAGES_ROOT,
} = {}) {
  if (!Array.isArray(entries))
    throw new TypeError("Current media registrations must be an array.");
  const inspected = [];
  const identities = new Set();
  const destinations = new Set();
  for (const entry of entries) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry))
      throw new TypeError("Invalid media registration.");
    if (entry.status === "HOLD" || entry.status === "rejected") continue;
    if (
      entry.status !== "approved" ||
      !local(entry.source) ||
      !/\.(?:png|jpe?g)$/iu.test(entry.source) ||
      typeof entry.src !== "string" ||
      !/^\/images\/[a-zA-Z0-9/_-]+\.webp$/u.test(entry.src) ||
      entry.src.includes("/thumbnails/") ||
      !/^[a-f0-9]{64}$/u.test(entry.sourceSha256) ||
      typeof entry.rightsRef !== "string" ||
      !entry.rightsRef.trim() ||
      typeof entry.semanticRef !== "string" ||
      !entry.semanticRef.trim() ||
      typeof entry.alt !== "string" ||
      !["informative", "decorative"].includes(entry.semanticRole) ||
      (entry.semanticRole === "informative"
        ? !entry.alt.trim()
        : entry.alt !== "")
    ) {
      throw new TypeError(
        "Invalid approved media source, rights or semantic inspection.",
      );
    }
    const identity = entry.identity;
    const commonScope = Object.hasOwn(entry, "scope");
    if (commonScope && Object.hasOwn(entry, "identity"))
      throw new TypeError(
        "Media registration must select one matching contract.",
      );
    const scopeKeys = commonScope
      ? commonSearchScopeKeys(entry.scope, {
          forms: Object.keys(dictionary.content_kinds),
          areas: dictionary.knowledge_areas.map(({ slug }) => slug),
        })
      : null;
    if (
      !commonScope &&
      (!identity ||
        typeof identity !== "object" ||
        Array.isArray(identity) ||
        Object.keys(identity).length !== identityFields.length ||
        identityFields.some((key) => !(key in identity)) ||
        !(
          identity.sourceIdentity === null ||
          (local(identity.sourceIdentity) &&
            identity.sourceIdentity.endsWith(".md"))
        ) ||
        !["ko", "en"].includes(identity.locale) ||
        !surfaces.has(identity.surface) ||
        !(
          identity.form === null ||
          Object.hasOwn(dictionary.content_kinds, identity.form)
        ) ||
        !(
          identity.role === null ||
          dictionary.content_kinds[identity.form]?.allowed_subkinds.includes(
            identity.role,
          )
        ) ||
        !(
          identity.primaryArea === null ||
          dictionary.knowledge_areas.some(
            ({ slug }) => slug === identity.primaryArea,
          )
        ) ||
        !(
          identity.domain === null ||
          dictionary.domains.some(({ id }) => id === identity.domain)
        ))
    ) {
      throw new TypeError("Invalid current media identity.");
    }
    const identityKey = scopeKeys
      ? JSON.stringify(scopeKeys)
      : JSON.stringify(identityFields.map((key) => identity[key]));
    const occupiedKeys = scopeKeys ?? [identityKey];
    if (
      occupiedKeys.some((key) => identities.has(key)) ||
      destinations.has(entry.src)
    )
      throw new TypeError("Duplicate current media identity or destination.");
    occupiedKeys.forEach((key) => identities.add(key));
    destinations.add(entry.src);
    const source = path.resolve(imagesRoot, entry.source);
    const relative = path.relative(path.resolve(imagesRoot), source);
    if (relative.startsWith("..") || path.isAbsolute(relative))
      throw new TypeError("Media source escapes image boundary.");
    assertSafeAssetPath(imagesRoot, true);
    assertSafeAssetPath(source);
    const bytes = readContainedAsset(path.resolve(imagesRoot), source);
    if (sha256(bytes) !== entry.sourceSha256)
      throw new TypeError("Current media source SHA256 mismatch.");
    if (bytes.length >= 192 * 1024)
      throw new TypeError(
        "Current media source must be <192KB without fidelity reduction.",
      );
    const metadata = await sharp(bytes).metadata();
    const expectedFormat =
      path.extname(entry.source).toLowerCase() === ".png" ? "png" : "jpeg";
    if (metadata.format !== expectedFormat)
      throw new TypeError("Current media source format mismatch.");
    const { info } = await sharp(bytes)
      .rotate()
      .raw()
      .toBuffer({ resolveWithObject: true });
    if (!info.width || !info.height)
      throw new TypeError("Current media dimensions cannot be decoded.");
    const record = {
      src: entry.src,
      width: info.width,
      height: info.height,
      alt: entry.alt,
      semanticRole: entry.semanticRole,
      registration: {
        status: "approved",
        ...(commonScope
          ? { scope: entry.scope }
          : {
              identity: Object.fromEntries(
                identityFields.map((key) => [key, identity[key]]),
              ),
            }),
        sourceSha256: entry.sourceSha256,
        rightsRef: entry.rightsRef,
        semanticRef: entry.semanticRef,
      },
    };
    inspected.push({
      key: sha256(identityKey),
      source,
      publicSource: entry.src.replace(
        /\.webp$/u,
        path.extname(entry.source).toLowerCase(),
      ),
      record,
    });
  }
  return inspected;
}
