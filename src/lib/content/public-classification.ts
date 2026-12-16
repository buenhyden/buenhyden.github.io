import type { RouteNode } from "../posts";
import { createCheckedAreaProjection } from "../../../scripts/lib/content/checked-classification-assignment.mjs";
import { canonicalFormFields } from "../../../scripts/lib/content/classification-dictionary.mjs";
import profileRegistry from "../../../config/contracts/document-profile-registry.json";
import { resolveContentProfile } from "../../../scripts/lib/content/content-profile-materializer.mjs";
import {
  buildPublicClassificationCatalogue,
  type ClassificationDictionary,
} from "./classification-catalogue";

export type PublicClassification = Readonly<{
  primaryArea: string | null;
  relatedAreas: readonly string[];
  views: readonly string[];
  form: string;
  role: string;
  completeness: "complete" | "assignment-missing";
}>;

/** Only authored Posts content participates; a matching type elsewhere is insufficient. */
export function isPublicClassificationApplicable(node: RouteNode): boolean {
  return (
    !node.isAlias &&
    /^\/(?:en\/)?posts\/(?:.*)$/u.test(node.routePath) &&
    /^(?:entries|collections|pages)\//u.test(node.sourcePath)
  );
}

export function createPublicClassificationProjector(
  dictionary: ClassificationDictionary,
  options?: { repoRoot?: string; env?: NodeJS.ProcessEnv },
): (node: RouteNode) => PublicClassification {
  const areaForSource = createCheckedAreaProjection(dictionary, options);
  return (node) => {
    if (!isPublicClassificationApplicable(node))
      throw new TypeError(
        "Public classification is not applicable to this route",
      );
    const catalogue = buildPublicClassificationCatalogue(dictionary);
    const role = node.meta.type;
    if (
      typeof role !== "string" ||
      !role.startsWith("content/") ||
      !(profileRegistry.canonical_types as string[]).includes(role)
    ) {
      throw new TypeError("Unknown public classification role");
    }
    const profile = resolveContentProfile({
      registry: {
        profiles: profileRegistry.profiles.filter(
          (candidate) =>
            candidate.layer === "content" &&
            candidate.enforcement === "semantic-enforced",
        ),
      },
      targetPath: `content/${node.sourcePath}`,
      type: role,
    });
    if (profile.frontmatter?.properties?.type?.const !== role)
      throw new TypeError("Unknown public classification role");
    const { contentKind, contentSubkind } = canonicalFormFields(
      dictionary,
      node.meta.content_kind,
      node.meta.content_subkind,
    );
    if (
      !contentKind ||
      !contentSubkind ||
      !catalogue.forms.some((form) => form.key === contentKind)
    ) {
      throw new TypeError("Unknown public classification form");
    }
    const categories = node.meta.categories;
    const sourcePrimary = Array.isArray(categories) ? categories[0] : undefined;
    if (
      typeof sourcePrimary !== "string" ||
      !catalogue.areas.some((area) => area.slug === sourcePrimary)
    ) {
      throw new TypeError("Unknown or missing source primary Area");
    }
    const sources = node.meta.zk_sources;
    const sourcePath =
      Array.isArray(sources) && typeof sources[0] === "string"
        ? sources[0]
        : undefined;
    if (sources !== undefined && sourcePath === undefined) {
      throw new TypeError("Invalid classification source locator");
    }
    const assignment = areaForSource(sourcePath, `content/${node.sourcePath}`);
    if (!assignment) {
      if (node.meta.draft !== true)
        throw new TypeError(
          "Selected public content has no checked Area assignment",
        );
      return {
        primaryArea: sourcePrimary,
        relatedAreas: [],
        views: [],
        form: contentKind,
        role,
        completeness: "assignment-missing",
      };
    }
    const slugForId = (id: string): string => {
      const area = catalogue.areas.find((candidate) => candidate.id === id);
      if (!area) throw new TypeError("Unknown assigned Area");
      return area.slug;
    };
    const primaryArea = slugForId(assignment.primary_area);
    if (primaryArea !== sourcePrimary)
      throw new TypeError("Source primary Area differs from checked assignment");
    const relatedAreas = assignment.related_areas.map(slugForId);
    for (const view of assignment.views) {
      if (!catalogue.views.some((candidate) => candidate.key === view))
        throw new TypeError("Unknown assigned View");
    }
    return {
      primaryArea,
      relatedAreas,
      views: assignment.views,
      form: contentKind,
      role,
      completeness: "complete",
    };
  };
}

export function projectPublicClassification(
  node: RouteNode,
  dictionary: ClassificationDictionary,
  options?: { repoRoot?: string; env?: NodeJS.ProcessEnv },
): PublicClassification {
  return createPublicClassificationProjector(dictionary, options)(node);
}
