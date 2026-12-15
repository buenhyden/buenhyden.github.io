import type { ContentKind } from "@/lib/content/content-metadata";
import registryManifest from "@/generated/thumbnail-registry.json";
import taxonomy from "@/generated/thumbnail-taxonomy.json";
import renderingProfile from "../../../config/content/content-rendering-profile.json";
import type { ThumbnailCandidates, ThumbnailMedia } from "./resolve-thumbnail";
import { commonSearchScopeKeys, selectCommonSearchMedia } from "../../../scripts/lib/media/common-search-media.mjs";

/**
 * Forms and knowledge areas come from the
 * generated taxonomy file (derived from the classification dictionary at build
 * time); nothing here lists them by hand.
 */
export const THUMBNAIL_FORMS = Object.freeze(
  taxonomy.forms,
) as readonly ContentKind[];
export type ThumbnailAreaSlug = string;
export const THUMBNAIL_AREAS: readonly ThumbnailAreaSlug[] = Object.freeze(
  taxonomy.areas,
);

const profileForms = Object.keys(renderingProfile.kind_defaults);
if (
  profileForms.length !== THUMBNAIL_FORMS.length ||
  THUMBNAIL_FORMS.some((form) => !profileForms.includes(form))
) {
  throw new TypeError(
    "Thumbnail taxonomy forms do not match the rendering profile kind_defaults.",
  );
}

const AREA_SET: ReadonlySet<string> = new Set(THUMBNAIL_AREAS);

export function isThumbnailArea(slug: unknown): slug is ThumbnailAreaSlug {
  return typeof slug === "string" && AREA_SET.has(slug);
}

type CommonSearchScope = Readonly<{
  surface: "search";
  kind: "area" | "form";
  key: string;
  locales: readonly ("ko" | "en")[];
}>;
export type CurrentMediaRegistration = ThumbnailMedia &
  Readonly<{
    registration: {
      status: "approved" | "HOLD" | "rejected";
      sourceSha256: string;
      rightsRef: string;
      semanticRef: string;
    } & ({ identity: Omit<ThumbnailCandidates, "authored">; scope?: never } |
      { scope: CommonSearchScope; identity?: never });
  }>;

export function assertThumbnailRegistry(
  candidate: unknown,
): asserts candidate is Record<string, CurrentMediaRegistration> {
  if (!candidate || typeof candidate !== "object" || Array.isArray(candidate))
    throw new TypeError("Thumbnail registry must be an object.");
  const paths = new Set<string>();
  const identities = new Set<string>();
  for (const [key, value] of Object.entries(candidate)) {
    const record = value as CurrentMediaRegistration;
    const registration = record?.registration;
    const identity = registration?.identity;
    const commonScope = registration && Object.hasOwn(registration, "scope");
    const scopeKeys = commonScope ? commonSearchScopeKeys(registration.scope, {
      forms: THUMBNAIL_FORMS, areas: THUMBNAIL_AREAS,
    }) : null;
    if (
      !record || Object.keys(record).length !== 6 ||
      typeof record.src !== "string" ||
      !/^\/images\/[a-zA-Z0-9/_-]+\.webp$/u.test(record.src) ||
      record.src.includes("/thumbnails/") ||
      !Number.isInteger(record.width) || record.width <= 0 ||
      !Number.isInteger(record.height) || record.height <= 0 ||
      typeof record.alt !== "string" ||
      !["decorative", "informative"].includes(record.semanticRole) ||
      (record.semanticRole === "informative" ? !record.alt.trim() : record.alt !== "") ||
      registration?.status !== "approved" || Object.keys(registration).length !== 5 ||
      !/^[a-f0-9]{64}$/u.test(registration.sourceSha256) ||
      typeof registration.rightsRef !== "string" || !registration.rightsRef.trim() ||
      typeof registration.semanticRef !== "string" || !registration.semanticRef.trim() ||
      (commonScope ? Object.hasOwn(registration, "identity") : (
      !identity || Object.keys(identity).length !== identityFields.length ||
      identityFields.some((field) => !(field in identity)) ||
      !["ko", "en"].includes(identity.locale) ||
      identityFields
        .filter((field) => !["locale", "surface"].includes(field))
        .some((field) => identity[field] !== null && typeof identity[field] !== "string")))
    ) {
      throw new TypeError(`Invalid current media registration inspection: ${key}`);
    }
    const identityKey = scopeKeys ? JSON.stringify(scopeKeys) : JSON.stringify(
      identityFields.map((field) => identity![field]),
    );
    const occupiedKeys = scopeKeys ?? [identityKey];
    if (paths.has(record.src) || occupiedKeys.some(key => identities.has(key)))
      throw new TypeError("Duplicate current media path or identity.");
    paths.add(record.src);
    occupiedKeys.forEach(key => identities.add(key));
  }
}

const identityFields = [
  "sourceIdentity",
  "locale",
  "form",
  "role",
  "primaryArea",
  "domain",
  "surface",
] as const;

export function validateThumbnailRegistry(
  value: unknown,
): Readonly<Record<string, CurrentMediaRegistration>> {
  assertThumbnailRegistry(value);
  return Object.freeze(value);
}

export function getCurrentThumbnailRegistryRecord(
  input: ThumbnailCandidates,
  records: Readonly<Record<string, unknown>> = registryManifest,
): ThumbnailMedia | null {
  const active = Object.fromEntries(
    Object.entries(records).filter(([, value]) => {
      const registration = (value as CurrentMediaRegistration)?.registration;
      return registration?.status !== "HOLD" && registration?.status !== "rejected";
    }),
  );
  const inspected = validateThumbnailRegistry(active);
  const selected = Object.values(inspected).find((record) =>
    record.registration.identity &&
    identityFields.every(
      (field) => record.registration.identity![field] === input[field],
    ),
  );
  return selected ?? selectCommonSearchMedia(input, Object.values(inspected)) ?? null;
}
