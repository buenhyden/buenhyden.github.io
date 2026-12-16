import type { RouteNode } from "../posts";
import { selectRouteNodes } from "../../../scripts/lib/content/content-selection.mjs";
import {
  buildPublicClassificationCatalogue,
  type ClassificationDictionary,
} from "./classification-catalogue";
import {
  isPublicClassificationApplicable,
  createPublicClassificationProjector,
  type PublicClassification,
} from "./public-classification";

export type PublicAreaEntry = Readonly<{
  href: string;
  title: string;
  sourceLocale: "ko" | "en";
  classification: PublicClassification;
}>;

export type PublicAreaDescriptor = Readonly<{
  slug: string;
  href: string;
  label: string;
  locale: "ko" | "en";
  primaryEntries: readonly PublicAreaEntry[];
  relatedEntries: readonly PublicAreaEntry[];
}>;

/** Server producer for the Posts reader. No private RouteNode is returned. */
export function buildPostsAreaNavigation(
  nodes: readonly RouteNode[],
  dictionary: ClassificationDictionary,
  locale: "ko" | "en",
  profile: "development" | "production",
): readonly PublicAreaDescriptor[] {
  const areas = buildPublicClassificationCatalogue(dictionary).areas;
  const projectClassification = createPublicClassificationProjector(dictionary);
  const membership = new Map(
    areas.map((area) => [
      area.slug,
      {
        primaryEntries: [] as PublicAreaEntry[],
        relatedEntries: [] as PublicAreaEntry[],
      },
    ]),
  );
  for (const node of selectRouteNodes(
    nodes.filter(isPublicClassificationApplicable),
    profile,
  )) {
    if (node.routePath === "/posts/" || node.routePath === "/en/posts/")
      continue;
    const classification = projectClassification(node);
    if (node.lang !== "ko" && node.lang !== "en")
      throw new TypeError("Unknown source locale");
    if (typeof node.meta.title !== "string" || !node.meta.title.trim())
      throw new TypeError("Missing Area entry title");
    const entry: PublicAreaEntry = {
      href: node.routePath,
      title: node.meta.title,
      sourceLocale: node.lang,
      classification: {
        primaryArea: classification.primaryArea,
        relatedAreas: classification.relatedAreas,
        views: classification.views,
        form: classification.form,
        role: classification.role,
        completeness: classification.completeness,
      },
    };
    membership.get(classification.primaryArea!)!.primaryEntries.push(entry);
    for (const related of classification.relatedAreas)
      membership.get(related)!.relatedEntries.push(entry);
  }
  return areas.map((area) => {
    const { primaryEntries, relatedEntries } = membership.get(area.slug)!;
    return {
      slug: area.slug,
      href: `${locale === "en" ? "/en" : ""}/posts/areas/${area.slug}/`,
      label: area.label[locale],
      locale,
      primaryEntries: primaryEntries.sort((a, b) =>
        a.href.localeCompare(b.href, "en"),
      ),
      relatedEntries: relatedEntries.sort((a, b) =>
        a.href.localeCompare(b.href, "en"),
      ),
    };
  });
}
