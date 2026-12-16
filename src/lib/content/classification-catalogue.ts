import type { ContentKind } from "@/lib/content/content-metadata";
import renderingProfile from "../../../config/content/content-rendering-profile.json";

type LocalizedLabel = Readonly<{ ko: string; en: string }>;

export type ContentKindCatalogueEntry = Readonly<{
  key: ContentKind;
  code: string;
  label: LocalizedLabel;
}>;

// Each form's code and labels come from the rendering profile, so a registered
// form needs data, not code.
export const CONTENT_KIND_CATALOGUE: readonly ContentKindCatalogueEntry[] =
  Object.freeze(
    (Object.keys(renderingProfile.kind_defaults) as ContentKind[]).map(
      (key) => {
        const entry = renderingProfile.kind_defaults[key];
        return Object.freeze({ key, code: entry.code, label: { ko: entry.labels.ko, en: entry.labels.en } });
      },
    ),
  );

export const CONTENT_KIND_KEYS = CONTENT_KIND_CATALOGUE.map(
  ({ key }) => key,
) as readonly ContentKind[];

export type ClassificationDictionary = Readonly<{
  knowledge_areas: readonly {
    id: string;
    slug: string;
    labels: LocalizedLabel;
  }[];
  views: readonly {
    id: string;
    labels: LocalizedLabel;
    members: readonly string[];
  }[];
  content_kinds: Readonly<
    Record<string, { allowed_subkinds: readonly string[] }>
  >;
}>;

export type PublicAreaIdentity = Readonly<{
  id: string;
  slug: string;
  label: LocalizedLabel;
}>;
export type PublicViewIdentity = Readonly<{
  key: string;
  label: LocalizedLabel;
  members: readonly string[];
}>;
export type PublicFormIdentity = Readonly<{
  key: string;
  code: string;
  label: LocalizedLabel;
}>;

function validLabel(label: LocalizedLabel | undefined): boolean {
  return Boolean(
    label &&
    typeof label.ko === "string" &&
    label.ko.trim() &&
    typeof label.en === "string" &&
    label.en.trim(),
  );
}

function distinct(values: readonly string[], name: string): void {
  if (new Set(values).size !== values.length)
    throw new TypeError(`Duplicate ${name}`);
}

/** Public identities come from the current registration, with no count ceiling. */
export function buildPublicClassificationCatalogue(
  dictionary: ClassificationDictionary,
  rendering: {
    kind_defaults: Record<string, { code: string; labels: LocalizedLabel }>;
  } = renderingProfile,
): Readonly<{
  areas: readonly PublicAreaIdentity[];
  views: readonly PublicViewIdentity[];
  forms: readonly PublicFormIdentity[];
}> {
  const areas = dictionary.knowledge_areas.map((area) => {
    if (
      !area ||
      typeof area.id !== "string" ||
      !area.id ||
      typeof area.slug !== "string" ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(area.slug) ||
      !validLabel(area.labels)
    )
      throw new TypeError("Invalid registered Area identity or labels");
    return { id: area.id, slug: area.slug, label: { ko: area.labels.ko, en: area.labels.en } };
  });
  distinct(
    areas.map((area) => area.id),
    "Area ID",
  );
  distinct(
    areas.map((area) => area.slug),
    "Area slug",
  );
  for (const language of ["ko", "en"] as const)
    distinct(
      areas.map((area) => area.label[language].trim().toLowerCase()),
      `Area ${language} label`,
    );
  const ids = new Set(areas.map((area) => area.id));
  const views = dictionary.views.map((view) => {
    if (
      !view ||
      typeof view.id !== "string" ||
      !view.id ||
      !validLabel(view.labels) ||
      !Array.isArray(view.members) ||
      view.members.some((member) => !ids.has(member))
    ) {
      throw new TypeError("Invalid registered View labels or members");
    }
    distinct(view.members, "View member");
    return {
      key: view.id,
      label: { ko: view.labels.ko, en: view.labels.en },
      members: view.members.map(
        (id) => areas.find((area) => area.id === id)!.slug,
      ),
    };
  });
  distinct(
    views.map((view) => view.key),
    "View ID",
  );
  for (const language of ["ko", "en"] as const)
    distinct(
      views.map((view) => view.label[language].trim().toLowerCase()),
      `View ${language} label`,
    );
  const forms = Object.entries(dictionary.content_kinds).map(([key, value]) => {
    const rendered = rendering.kind_defaults[key];
    if (
      !value ||
      !Array.isArray(value.allowed_subkinds) ||
      !rendered ||
      !validLabel(rendered.labels) ||
      typeof rendered.code !== "string" ||
      !rendered.code.trim()
    ) {
      throw new TypeError("Missing registered form labels or code");
    }
    return { key, code: rendered.code, label: { ko: rendered.labels.ko, en: rendered.labels.en } };
  });
  if (forms.length !== Object.keys(rendering.kind_defaults).length)
    throw new TypeError("Unmatched registered form");
  distinct(
    forms.map((form) => form.code),
    "form code",
  );
  for (const language of ["ko", "en"] as const)
    distinct(
      forms.map((form) => form.label[language].trim().toLowerCase()),
      `form ${language} label`,
    );
  return { areas, views, forms };
}
