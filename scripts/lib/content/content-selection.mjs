import path from "node:path";
import { CONTENT_ROOT } from "../workspace/repository-layout.mjs";

const PROFILES = new Set(["development", "production"]);

/** BLOG_ENV is editorial policy; NODE_ENV remains the framework's execution mode. */
export function resolveEditorialProfile(env) {
  const profile = env?.BLOG_ENV;
  if (!PROFILES.has(profile)) {
    throw new TypeError("BLOG_ENV must be explicitly development or production");
  }
  return profile;
}

/** Select a candidate without changing its metadata or granting publication approval. */
export function selectContent(frontmatter, { profile, sourcePath }) {
  if (!PROFILES.has(profile)) {
    throw new TypeError(`${sourcePath}: profile must be development or production`);
  }
  if (
    frontmatter === null ||
    typeof frontmatter !== "object" ||
    Array.isArray(frontmatter) ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(frontmatter))
  ) {
    throw new TypeError(`${sourcePath}: frontmatter must be a plain mapping`);
  }

  if (!Object.hasOwn(frontmatter, "draft")) {
    throw new TypeError(`${sourcePath}: content requires a boolean draft`);
  }
  const effectiveDraft = frontmatter.draft;
  if (typeof effectiveDraft !== "boolean") {
    throw new TypeError(`${sourcePath}: draft must be a boolean`);
  }
  return {
    included: profile === "development" || effectiveDraft === false,
    effectiveDraft,
  };
}

/** Select on a route node's already-resolved metadata, without touching Vault/content source. */
export function isNodeSelected(node, profile) {
  const source = node.sourcePath?.replaceAll("\\", "/");
  const relativeSource = source === undefined ? undefined : path.isAbsolute(source)
    ? path.relative(process.env.CONTENT_ROOT ?? CONTENT_ROOT, source).replaceAll("\\", "/")
    : source.replace(/^content\//u, "");
  const sourcePath = relativeSource === undefined ? undefined : `content/${relativeSource}`;
  return selectContent(node.meta ?? {}, { profile, sourcePath }).included;
}

/** Filter route nodes by the same shared draft policy `selectContent` enforces. */
export function selectRouteNodes(nodes, profile) {
  return nodes.filter((node) => isNodeSelected(node, profile));
}
