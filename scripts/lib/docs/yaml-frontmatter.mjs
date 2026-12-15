import { createRequire } from "node:module";
import path from "node:path";
import { WEB_ROOT } from "../workspace/repository-layout.mjs";

const matter = createRequire(path.join(WEB_ROOT, "package.json"))(
  "gray-matter",
);

// Match gray-matter's BOM and opening boundary before it selects an engine or cache entry.
export function assertYamlFrontmatterOpening(source) {
  if (typeof source !== "string" && !Buffer.isBuffer(source)) {
    throw new TypeError("expected input to be a string or buffer");
  }
  const text = source.toString().replace(/^\uFEFF/u, "");
  if (!text.startsWith("---") || text[3] === "-") return;
  if (text.slice(3).split(/\r?\n/u, 1)[0].trim()) {
    throw new Error("YAML frontmatter requires a plain --- opening delimiter");
  }
}

// Callers may preserve the calendar's trusted YAML schema, never select other engines.
export function parseYamlFrontmatter(source, options) {
  assertYamlFrontmatterOpening(source);
  if (options !== undefined) {
    if (
      !options ||
      typeof options !== "object" ||
      Array.isArray(options) ||
      Object.keys(options).some((key) => key !== "engines")
    ) {
      throw new TypeError("unsupported YAML frontmatter options");
    }
    if (
      options.engines !== undefined &&
      (!options.engines ||
        Object.keys(options.engines).some((key) => key !== "yaml") ||
        typeof options.engines.yaml !== "function")
    ) {
      throw new TypeError("only a trusted YAML parser may be supplied");
    }
  }
  return matter(source, options);
}
