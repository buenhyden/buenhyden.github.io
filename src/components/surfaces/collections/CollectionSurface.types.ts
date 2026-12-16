import type { LanguageCode } from "@/lib/config/site-config";
import type { ContentKind } from "@/lib/content/content-metadata";
import type { PublicAreaDescriptor } from "@/lib/content/posts-area-navigation";
import type { PublicClassification } from "@/lib/content/public-classification";
import type {
  ContentSection,
  ResolvedThumbnail,
} from "@/lib/content/resolve-thumbnail";

export type { ContentSection } from "@/lib/content/resolve-thumbnail";

export interface CollectionEntry {
  key: string;
  title: string;
  href: string;
  sourceLocale?: "ko" | "en";
  description?: string;
  date?: string;
  content: string;
  categories: string[];
  tags: string[];
  /** Localized label of the first category, else the first tag. */
  subjectLabel?: string;
  series?: string;
  section: ContentSection;
  contentKind?: ContentKind;
  contentSubkind?: string;
  /** Knowledge area whose art represents the entry. */
  area?: string;
  classification?: PublicClassification;
  classificationLabels?: {
    relatedAreas: string[];
    views: string[];
    form: string;
  };
}

export interface CollectionRepresentative {
  entryKey: string;
  thumbnail: ResolvedThumbnail;
}

export interface CollectionSurfaceModel {
  kind: ContentSection;
  language: LanguageCode;
  title: string;
  description: string;
  entries: CollectionEntry[];
  representative: CollectionRepresentative | null;
  areas?: readonly PublicAreaDescriptor[];
  activeArea?: PublicAreaDescriptor;
  taxonomyLinks?: Array<{ label: string; href: string }>;
  taxonomyDestinations?: {
    categories: string[];
    tags: string[];
  };
  breadcrumbItems: Array<{
    label: string;
    href: string;
    active?: boolean;
  }>;
  pagination: {
    page: number;
    totalPages: number;
    totalItems: number;
    previousHref?: string;
    nextHref?: string;
  };
}
