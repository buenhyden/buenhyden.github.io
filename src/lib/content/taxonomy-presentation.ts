import {
  CONTENT_KIND_KEYS,
  type ContentKind,
} from "@/lib/content/content-metadata";
import {
  resolveThumbnail,
  type ContentSection,
  type ResolvedThumbnail,
} from "@/lib/content/resolve-thumbnail";
import {
  isThumbnailArea,
  type ThumbnailAreaSlug,
} from "@/lib/content/thumbnail-registry";
import type { LanguageCode } from "@/lib/config/site-config";

export interface TaxonomyMember {
  readonly section: ContentSection;
  readonly contentKind?: ContentKind;
  readonly area?: ThumbnailAreaSlug;
  readonly isBranch?: boolean;
}

function unanimous<T>(
  members: readonly TaxonomyMember[],
  pick: (member: TaxonomyMember) => T | undefined,
): T | undefined {
  const values = members.map(pick);
  const [first] = values;
  return first !== undefined && values.every((value) => value === first)
    ? first
    : undefined;
}

export function resolveTaxonomyRepresentative(
  members: readonly TaxonomyMember[],
  slug: string,
  language: LanguageCode,
): ResolvedThumbnail | null {
  const publicMembers = members.filter((member) => !member.isBranch);
  return resolveThumbnail({
    sourceIdentity: null,
    locale: language,
    form: CONTENT_KIND_KEYS.includes(slug as ContentKind)
      ? (slug as ContentKind)
      : unanimous(publicMembers, (member) => member.contentKind) ?? null,
    role: null,
    primaryArea: isThumbnailArea(slug)
      ? slug
      : unanimous(publicMembers, (member) => member.area) ?? null,
    domain: null,
    surface: "taxonomy",
    authored: null,
  });
}
