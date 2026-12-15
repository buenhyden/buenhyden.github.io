import { CONFIG_ROOT } from "../../../scripts/lib/workspace/repository-layout.mjs";
import fs from "fs";
import jsYaml from "js-yaml";
import path from "path";
import { editorialProfile } from "../content/editorial-selection.ts";
import { normalizeImageOptimizationConfig } from "../media/image-optimization.ts";
import {
  normalizeSearchRuntimeConfig,
  SEARCH_SETTING_KEYS,
} from "./search-settings.ts";
import type {
  AttributeConfig,
  AssetResolutionConfig,
  EngagementConfig,
  GiscusConfig,
  ImageOptimizationConfig,
  LanguageCode,
  LocalizedString,
  MenuItem,
  SiteConfig,
  SiteEnv,
  SiteProfile,
  SurfacePresentationFamily,
} from "./site-config.ts";

type LoadOptions = {
  env?: SiteEnv;
  site?: SiteProfile;
  configDir?: string;
};

/** Site-profile layers that sit on top of the environment layer. */
const SITE_PROFILE_LAYERS: Record<SiteProfile, string | undefined> = {
  blog: undefined,
  business: "business",
};

/**
 * Reads `SITE_PROFILE`. Unset or empty selects the blog, so every existing
 * build keeps its output; any other unknown value fails instead of silently
 * building the blog under a different name.
 */
export function resolveSiteProfile(
  raw: string | undefined = process.env.SITE_PROFILE,
): SiteProfile {
  const value = (raw ?? "").trim();
  if (value === "" || value === "blog") return "blog";
  if (value === "business") return "business";
  throw new Error(
    `Invalid SITE_PROFILE "${value}": expected "blog" or "business".`,
  );
}

// The environment owns the editorial policy and its label; a site-profile
// layer only changes what the site is, never which drafts it may include.
const SITE_LAYER_FORBIDDEN_KEYS: Record<string, string[]> = {
  config: ["buildDrafts"],
  params: ["env"],
};

function assertSiteLayerScope(
  layerName: string,
  logicalName: string,
  layer: Record<string, unknown>,
) {
  for (const key of SITE_LAYER_FORBIDDEN_KEYS[logicalName] ?? []) {
    if (Object.hasOwn(layer, key)) {
      throw new Error(
        `Site profile layer "${layerName}" must not set ${logicalName}.${key}; the environment layer owns it.`,
      );
    }
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.prototype.toString.call(value) === "[object Object]"
  );
}

function deepMerge(
  base: Record<string, unknown>,
  override: Record<string, unknown>,
): Record<string, unknown> {
  const result: Record<string, unknown> = { ...base };

  for (const [key, value] of Object.entries(override)) {
    const baseValue = result[key];

    if (isPlainObject(baseValue) && isPlainObject(value)) {
      result[key] = deepMerge(baseValue, value);
      continue;
    }

    result[key] = value;
  }

  return result;
}

const RETIRED_PARAM_PATHS = [
  "authorTimeZone",
  "assets.safari_pinned_tab",
  "image",
  "blog",
  "documentation",
  "layout.pageMaxWidth",
  "taxonomy.primaryTaxonomy",
  "discovery",
  "home.featuredSections",
  "home.readingPosture",
  "home.recentHighlights",
  "home.showSectionCounts",
] as const;

const RETIRED_ATTRIBUTE_PATHS = [
  "uiText.homeSurface",
  "uiText.mobileMenu.archiveNavigation",
  "uiText.recentEntries",
  "uiText.searchModal",
  "uiText.taxonomyModal",
  "uiText.searchPage.indexedEntries",
  "uiText.searchPage.sections",
  "uiText.mobileMenu.closeMenu",
  "uiText.mobileMenu.series",
  "uiText.mobileMenu.taxonomy",
  "uiText.mobileMenu.sectionRail",
  "uiText.mobileMenu.onThisPage",
  "uiText.mobileMenu.sections",
  "uiText.seriesPage.subtitle",
  "uiText.seriesPage.heading",
  "uiText.seriesPage.source",
  "uiText.seriesPage.registryLabel",
  "uiText.searchSections.home",
] as const;

function hasOwnConfigPath(
  root: Record<string, unknown>,
  dottedPath: string,
): boolean {
  let current: unknown = root;

  for (const segment of dottedPath.split(".")) {
    if (
      !isPlainObject(current) ||
      !Object.prototype.hasOwnProperty.call(current, segment)
    ) {
      return false;
    }
    current = current[segment];
  }

  return true;
}

function assertNoRetiredFrontendSettings(
  params: Record<string, unknown>,
  attributes: Record<string, unknown>,
  menus: Record<string, unknown>,
) {
  const findings: string[] = [
    ...RETIRED_PARAM_PATHS.filter((configPath) =>
      hasOwnConfigPath(params, configPath),
    ),
    ...RETIRED_ATTRIBUTE_PATHS.filter((configPath) =>
      hasOwnConfigPath(attributes, configPath),
    ),
  ].sort();

  const registry = isPlainObject(attributes.designSystem)
    ? attributes.designSystem
    : attributes;
  const registryPrefix = isPlainObject(attributes.designSystem)
    ? "designSystem."
    : "";
  for (const [rawKey, value] of Object.entries(registry)) {
    const key = normalizeAttributeKey(rawKey);
    if (!key || key === "uitext") continue;
    if (
      ["neutral", "documentation", "knowledge", "search", "series"].includes(
        key,
      )
    ) {
      findings.push(`${registryPrefix}${key}`);
    }
    if (isPlainObject(value) && Object.hasOwn(value, "surface")) {
      findings.push(`${registryPrefix}${key}.surface`);
    }
  }
  if (Array.isArray(menus.main)) {
    menus.main.forEach((item, index) => {
      if (!isPlainObject(item)) return;
      const identifier = toStringValue(item.identifier);
      const section = toStringValue(item.url)
        ?.replace(/^\/(?:en\/|ko\/)?/, "")
        .replace(/\/$/, "");
      const prefix = `menus.main[${index}]`;
      if (
        ["series", "tags", "categories"].some(
          (key) => identifier === key || section === key,
        )
      ) {
        findings.push(prefix);
      }
      if (Object.hasOwn(item, "attribute"))
        findings.push(`${prefix}.attribute`);
      if (
        Object.hasOwn(item, "family") &&
        !["posts", "blog", "til"].some(
          (key) => identifier === key || section === key,
        )
      ) {
        findings.push(`${prefix}.family`);
      }
    });
  }

  if (findings.length > 0) {
    throw new Error(
      `Retired frontend config settings: ${findings.sort().join(", ")}`,
    );
  }
}

function readTextFileIfExists(filePath: string): string | null {
  if (!fs.existsSync(filePath)) return null;
  return fs.readFileSync(filePath, "utf8");
}

function assertSafeYamlKeys(value: unknown): void {
  const visited = new WeakSet<object>();
  const pending: unknown[] = [value];
  while (pending.length > 0) {
    const current = pending.pop();
    if (!current || typeof current !== "object" || visited.has(current))
      continue;
    visited.add(current);
    for (const [key, nested] of Object.entries(current)) {
      if (["__proto__", "constructor", "prototype"].includes(key))
        throw new Error("Unsafe YAML configuration key");
      pending.push(nested);
    }
  }
}

function parseYamlFile(filePath: string): Record<string, unknown> {
  const raw = readTextFileIfExists(filePath);
  if (raw === null) return {};
  try {
    const parsed = jsYaml.load(raw) as unknown;
    assertSafeYamlKeys(parsed);
    return isPlainObject(parsed) ? parsed : {};
  } catch (error) {
    throw new Error(
      `Failed to parse YAML config: ${filePath}\n${
        error instanceof Error ? error.message : String(error)
      }`,
      { cause: error },
    );
  }
}

function parseTomlFile(filePath: string): Record<string, unknown> {
  const raw = readTextFileIfExists(filePath);
  if (raw === null) return {};
  try {
    const parsed = parseToml(raw);
    return isPlainObject(parsed) ? parsed : {};
  } catch (error) {
    throw new Error(
      `Failed to parse TOML config: ${filePath}\n${
        error instanceof Error ? error.message : String(error)
      }`,
      { cause: error },
    );
  }
}

function stripTomlComment(line: string): string {
  let inString = false;
  let escaped = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];

    if (char === "\\" && !escaped) {
      escaped = true;
      continue;
    }

    if (char === '"' && !escaped) {
      inString = !inString;
    }

    if (char === "#" && !inString) {
      return line.slice(0, index);
    }

    escaped = false;
  }

  return line;
}

function isSafeTomlKey(key: string): boolean {
  return (
    /^[A-Za-z0-9_-]+$/u.test(key) &&
    !["__proto__", "constructor", "prototype"].includes(key)
  );
}

function parseTomlString(value: string): string {
  const trimmed = value.trim();
  if (!trimmed.startsWith('"') || !trimmed.endsWith('"')) {
    throw new Error(`Invalid TOML string: ${value}`);
  }
  return trimmed.slice(1, -1);
}

function splitTomlCommaSeparated(input: string): string[] {
  const parts: string[] = [];
  let current = "";
  let inString = false;
  let escaped = false;
  let arrayDepth = 0;
  let objectDepth = 0;

  for (const char of input) {
    if (escaped) {
      current += char;
      escaped = false;
      continue;
    }

    if (char === "\\") {
      current += char;
      escaped = true;
      continue;
    }

    if (char === '"') {
      inString = !inString;
      current += char;
      continue;
    }

    if (!inString) {
      if (char === "[") arrayDepth += 1;
      if (char === "]") arrayDepth = Math.max(0, arrayDepth - 1);
      if (char === "{") objectDepth += 1;
      if (char === "}") objectDepth = Math.max(0, objectDepth - 1);

      if (char === "," && arrayDepth === 0 && objectDepth === 0) {
        const trimmed = current.trim();
        if (trimmed.length > 0) {
          parts.push(trimmed);
        }
        current = "";
        continue;
      }
    }

    current += char;
  }

  const trimmed = current.trim();
  if (trimmed.length > 0) {
    parts.push(trimmed);
  }

  return parts;
}

function parseTomlArray(value: string): unknown[] {
  const trimmed = value.trim();
  if (!trimmed.startsWith("[") || !trimmed.endsWith("]")) {
    throw new Error(`Invalid TOML array: ${value}`);
  }
  const inner = trimmed.slice(1, -1).trim();
  if (inner.length === 0) return [];
  return splitTomlCommaSeparated(inner).map(parseTomlValue);
}

function parseTomlInlineTable(value: string): Record<string, unknown> {
  const trimmed = value.trim();
  if (!trimmed.startsWith("{") || !trimmed.endsWith("}")) {
    throw new Error(`Invalid TOML inline table: ${value}`);
  }
  const inner = trimmed.slice(1, -1).trim();
  if (inner.length === 0) return {};

  const result: Record<string, unknown> = {};
  const pairs = splitTomlCommaSeparated(inner);
  for (const pair of pairs) {
    const eqIndex = pair.indexOf("=");
    if (eqIndex === -1) continue;
    const k = pair.slice(0, eqIndex).trim();
    const vRaw = pair.slice(eqIndex + 1).trim();
    if (k.length > 0) {
      if (!isSafeTomlKey(k)) throw new Error("Unsupported TOML inline key");
      if (Object.hasOwn(result, k))
        throw new Error("Duplicate TOML inline key");
      result[k] = parseTomlValue(vRaw);
    }
  }
  return result;
}

function parseTomlValue(value: string): unknown {
  const trimmed = value.trim();
  if (trimmed === "true") return true;
  if (trimmed === "false") return false;
  if (trimmed.startsWith('"')) return parseTomlString(trimmed);
  if (trimmed.startsWith("[")) return parseTomlArray(trimmed);
  if (trimmed.startsWith("{")) return parseTomlInlineTable(trimmed);

  const num = Number(trimmed);
  if (trimmed.length > 0 && !Number.isNaN(num) && Number.isFinite(num)) {
    return num;
  }

  if (/^[a-zA-Z0-9_.-]+$/.test(trimmed)) {
    return trimmed;
  }

  const charCodes = Array.from(trimmed)
    .map((c) => c.charCodeAt(0))
    .join(",");
  throw new Error(
    `Unsupported TOML value: "${trimmed}" (length: ${trimmed.length}, codes: ${charCodes})`,
  );
}

function ensurePathObject(
  root: Record<string, unknown>,
  segments: string[],
): Record<string, unknown> {
  let current = root;
  for (const segment of segments) {
    const existing = current[segment];
    if (isPlainObject(existing)) {
      current = existing;
      continue;
    }
    if (Object.hasOwn(current, segment))
      throw new Error("TOML table conflicts with a value");
    const next: Record<string, unknown> = {};
    current[segment] = next;
    current = next;
  }
  return current;
}

function parseToml(input: string): Record<string, unknown> {
  const root: Record<string, unknown> = {};
  let currentTablePath: string[] = [];
  let currentArrayTable: { name: string; obj: Record<string, unknown> } | null =
    null;
  const explicitTables = new Set<string>();
  const arrayTables = new Set<string>();
  const assignedPaths = new Set<string>();

  const lines = input.split(/\r?\n/);
  for (const originalLine of lines) {
    const line = stripTomlComment(originalLine).trim();
    if (line.length === 0) continue;

    if (line.startsWith("[[") && line.endsWith("]]")) {
      const tableName = line.slice(2, -2).trim();
      if (tableName.length === 0) continue;
      if (!isSafeTomlKey(tableName))
        throw new Error("Unsupported TOML array table name");
      if (
        explicitTables.has(tableName) ||
        (Object.hasOwn(root, tableName) && !arrayTables.has(tableName))
      )
        throw new Error("TOML array table conflicts with an existing value");
      const arr = root[tableName];
      const nextObj: Record<string, unknown> = {};
      if (Array.isArray(arr)) {
        arr.push(nextObj);
      } else {
        root[tableName] = [nextObj];
      }
      currentTablePath = [];
      currentArrayTable = { name: tableName, obj: nextObj };
      arrayTables.add(tableName);
      continue;
    }

    if (line.startsWith("[") && line.endsWith("]")) {
      const tableName = line.slice(1, -1).trim();
      if (tableName.length === 0) continue;
      const segments = tableName.split(".").map((s) => s.trim());
      if (segments.some((segment) => !isSafeTomlKey(segment)))
        throw new Error("Unsupported TOML table name");
      const normalizedTableName = segments.join(".");
      if (
        explicitTables.has(normalizedTableName) ||
        segments.some((_, i) =>
          assignedPaths.has(segments.slice(0, i + 1).join(".")),
        )
      )
        throw new Error("Duplicate or conflicting TOML table");
      explicitTables.add(normalizedTableName);
      currentArrayTable = null;
      currentTablePath = segments;
      ensurePathObject(root, currentTablePath);
      continue;
    }

    const eqIndex = line.indexOf("=");
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    const valueRaw = line.slice(eqIndex + 1).trim();
    if (key.length === 0) continue;
    if (!isSafeTomlKey(key)) throw new Error("Unsupported TOML key");

    const value = parseTomlValue(valueRaw);

    if (currentArrayTable) {
      if (Object.hasOwn(currentArrayTable.obj, key))
        throw new Error("Duplicate TOML key");
      currentArrayTable.obj[key] = value;
      continue;
    }

    const table = ensurePathObject(root, currentTablePath);
    if (Object.hasOwn(table, key)) throw new Error("Duplicate TOML key");
    table[key] = value;
    assignedPaths.add([...currentTablePath, key].join("."));
  }

  return root;
}

function loadLogicalConfig(
  folderPath: string,
  logicalName: "attributes" | "config" | "params" | "menus",
): Record<string, unknown> {
  const fileNames = [logicalName];

  for (const name of fileNames) {
    const yamlPath = path.join(folderPath, `${name}.yml`);
    const tomlPath = path.join(folderPath, `${name}.toml`);

    if (fs.existsSync(yamlPath)) {
      return parseYamlFile(yamlPath);
    }
    if (fs.existsSync(tomlPath)) {
      return parseTomlFile(tomlPath);
    }
  }

  return {};
}

function resolveEnv(): SiteEnv {
  if (process.env.PLAYWRIGHT_TEST === "1") return "test";
  return editorialProfile();
}

function toBoolean(value: unknown): boolean | undefined {
  if (typeof value === "boolean") return value;
  return undefined;
}

function toNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  return undefined;
}

function toStringValue(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim().length > 0) return value;
  return undefined;
}

function assertEnvironmentConfigLabel(
  rawParams: Record<string, unknown>,
  env: SiteEnv,
) {
  const configuredLabel = toStringValue(rawParams.env);
  if (!configuredLabel) return;

  const selectedLayer = env === "test" ? "development" : env;
  if (configuredLabel !== selectedLayer) {
    throw new Error(
      `Environment config label "${configuredLabel}" does not match selected environment "${env}".`,
    );
  }
}

function toStringArray(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const result = value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
  return result.length > 0 ? result : undefined;
}

function toLocalizedString(value: unknown): LocalizedString | undefined {
  if (typeof value === "string") {
    return { default: value } as LocalizedString;
  }
  if (isPlainObject(value)) {
    const raw = value as Record<string, unknown>;
    const def = toStringValue(raw.default);
    if (!def) return undefined;

    const result = { default: def } as Record<string, string>;
    for (const [key, val] of Object.entries(raw)) {
      if (key === "default") continue;
      const s = toStringValue(val);
      if (s) result[key] = s;
    }
    return result as LocalizedString;
  }
  return undefined;
}

function toLocalizedHomeFeaturedPost(
  value: unknown,
): LocalizedString | undefined {
  if (value === undefined) return undefined;

  if (!isPlainObject(value)) {
    throw new Error(
      "home.featuredPost must be a localized route map with default, ko, and en paths.",
    );
  }

  const featuredPost = toLocalizedString(value);
  if (!featuredPost) {
    throw new Error(
      "home.featuredPost must be a localized route map with a default path.",
    );
  }

  for (const language of ALL_LANGUAGE_CODES) {
    const routePath = toStringValue(value[language]);
    if (!routePath) {
      throw new Error(
        `home.featuredPost must define a non-empty ${language} route path.`,
      );
    }

    if (!routePath.startsWith("/") || !routePath.endsWith("/")) {
      throw new Error(
        `home.featuredPost.${language} must be an absolute route path with a trailing slash.`,
      );
    }

    if (language === "en" && !routePath.startsWith("/en/")) {
      throw new Error(
        "home.featuredPost.en must resolve inside the /en/ route namespace.",
      );
    }

    if (language === "ko" && routePath.startsWith("/en/")) {
      throw new Error(
        "home.featuredPost.ko must resolve inside the default-language route namespace.",
      );
    }
  }

  return featuredPost;
}

function requireStringConfig(value: unknown, name: string): string {
  const resolved = toStringValue(value);
  if (resolved) return resolved;
  throw new Error(`Missing required config value: ${name}.`);
}

function requireNumberConfig(value: unknown, name: string): number {
  const resolved = toNumber(value);
  if (resolved !== undefined) return resolved;
  throw new Error(`Missing required numeric config value: ${name}.`);
}

function requireBooleanConfig(value: unknown, name: string): boolean {
  const resolved = toBoolean(value);
  if (resolved !== undefined) return resolved;
  throw new Error(`Missing required boolean config value: ${name}.`);
}

function requireLocalizedStringConfig(
  value: unknown,
  name: string,
): LocalizedString {
  const resolved = toLocalizedString(value);
  if (resolved) return resolved;
  throw new Error(`Missing required localized config value: ${name}.`);
}

function pickLocalizedText(
  value: unknown,
  fallback: LocalizedString,
): LocalizedString {
  return toLocalizedString(value) ?? fallback;
}

function toSurfacePresentationFamily(
  value: unknown,
): SurfacePresentationFamily | undefined {
  return value === "blog" || value === "documentation" || value === "knowledge"
    ? value
    : undefined;
}

function normalizeAttributeKey(value: string): string {
  return value.trim().toLowerCase();
}

function pickAttributes(
  rawAttributes: Record<string, unknown>,
): SiteConfig["attributes"] {
  const attributes: SiteConfig["attributes"] = {};
  const rawAttributeRegistry = isPlainObject(rawAttributes.designSystem)
    ? rawAttributes.designSystem
    : rawAttributes;

  for (const [rawKey, rawValue] of Object.entries(rawAttributeRegistry)) {
    const key = normalizeAttributeKey(rawKey);
    if (key === "uitext") continue;
    if (!key || !isPlainObject(rawValue)) continue;

    const label = toLocalizedString(rawValue.label);
    if (!label) {
      throw new Error(`Missing label for config attribute "${rawKey}".`);
    }

    const attributeConfig: AttributeConfig = {
      label,
      description: toLocalizedString(rawValue.description),
    };

    attributes[key] = attributeConfig;
  }

  return attributes;
}

const ALL_LANGUAGE_CODES: LanguageCode[] = ["ko", "en"];

function normalizeLanguageCode(input?: string): LanguageCode | undefined {
  const normalized = (input ?? "").trim().toLowerCase();
  if (normalized === "en" || normalized === "english") return "en";
  if (normalized === "ko" || normalized === "korean") return "ko";
  return undefined;
}

function normalizeDefaultLanguage(input?: string): LanguageCode {
  return normalizeLanguageCode(input) ?? "ko";
}

function normalizeSupportedLanguages(
  input: string[] | undefined,
  defaultLanguageCode: LanguageCode,
): LanguageCode[] {
  const normalized = (input ?? [])
    .map((value) => normalizeLanguageCode(value))
    .filter((value): value is LanguageCode => Boolean(value));

  const deduped = Array.from(new Set(normalized));

  if (deduped.length === 0) {
    return [
      defaultLanguageCode,
      ...ALL_LANGUAGE_CODES.filter((lang) => lang !== defaultLanguageCode),
    ];
  }

  if (!deduped.includes(defaultLanguageCode)) {
    deduped.unshift(defaultLanguageCode);
  }

  return deduped;
}

function normalizeCharset(input?: string): string {
  const trimmed = input?.trim();
  if (!trimmed) return "UTF-8";
  return trimmed.toUpperCase();
}

function pickParams(
  rawParams: Record<string, unknown>,
  rawAttributes: Record<string, unknown> = {},
): SiteConfig["params"] {
  const showDefaultRaw = isPlainObject(rawParams.showDefault)
    ? rawParams.showDefault
    : {};
  const tocRaw = isPlainObject(showDefaultRaw.toc) ? showDefaultRaw.toc : {};

  const showDefault: SiteConfig["params"]["showDefault"] = {
    comments: toBoolean(showDefaultRaw.comments),
    wordCount: toBoolean(showDefaultRaw.wordCount),
    readingTime: toBoolean(showDefaultRaw.readingTime),
    toc: {
      enabled: toBoolean(tocRaw.enabled) ?? true,
      tocOpen: toBoolean(tocRaw.tocOpen) ?? false,
    },
  };

  const assetsRaw = isPlainObject(rawParams.assets) ? rawParams.assets : {};
  const assets: SiteConfig["params"]["assets"] = {
    favicon: toStringValue(assetsRaw.favicon),
    favicon16x16: toStringValue(assetsRaw.favicon16x16),
    favicon32x32: toStringValue(assetsRaw.favicon32x32),
    apple_touch_icon: toStringValue(assetsRaw.apple_touch_icon),
  };

  const profileRaw = isPlainObject(rawParams.profile) ? rawParams.profile : {};
  const profile: SiteConfig["params"]["profile"] = {
    enabled: toBoolean(profileRaw.enabled) ?? true,
    title:
      toLocalizedString(profileRaw.title) ?? toStringValue(profileRaw.title),
    subtitle:
      toLocalizedString(profileRaw.subtitle) ??
      toStringValue(profileRaw.subtitle),
    imageUrl:
      toStringValue(profileRaw.imageUrl) ?? "/avatar/editorial-avatar.png",
    imageWidth: toNumber(profileRaw.imageWidth),
    imageHeight: toNumber(profileRaw.imageHeight),
    imageTitle:
      toLocalizedString(profileRaw.imageTitle) ??
      toStringValue(profileRaw.imageTitle),
  };

  const labelRaw = isPlainObject(rawParams.label) ? rawParams.label : {};
  const label: SiteConfig["params"]["label"] = {
    text: toStringValue(labelRaw.text),
    icon: toStringValue(labelRaw.icon),
    iconHeight: toNumber(labelRaw.iconHeight),
  };

  const socialIconsRaw = rawParams.socialIcons;
  let socialIcons: SiteConfig["params"]["socialIcons"];
  if (Array.isArray(socialIconsRaw)) {
    socialIcons = socialIconsRaw
      .map((icon: unknown) => {
        if (!isPlainObject(icon)) return undefined;
        return {
          name: toStringValue(icon.name) ?? "",
          url: toStringValue(icon.url) ?? "",
        };
      })
      .filter((icon): icon is { name: string; url: string } =>
        Boolean(icon && icon.name && icon.url),
      );
  }

  const uiTextRaw = isPlainObject(rawAttributes.uiText)
    ? rawAttributes.uiText
    : {};
  const uiSearchPageRaw = isPlainObject(uiTextRaw.searchPage)
    ? uiTextRaw.searchPage
    : {};
  const uiMobileMenuRaw = isPlainObject(uiTextRaw.mobileMenu)
    ? uiTextRaw.mobileMenu
    : {};
  const uiSearchSectionsRaw = isPlainObject(uiTextRaw.searchSections)
    ? uiTextRaw.searchSections
    : {};
  const uiText: SiteConfig["params"]["uiText"] = {
    searchPage: {
      title: pickLocalizedText(uiSearchPageRaw.title, {
        default: "Search all writing",
        ko: "전체 글 검색",
        en: "Search all writing",
      }),
      description: pickLocalizedText(uiSearchPageRaw.description, {
        default:
          "Search published technical notes, essays, and TIL by title or topic.",
        ko: "공개된 기술 노트, 에세이, TIL을 제목이나 주제로 검색합니다.",
        en: "Search published technical notes, essays, and TIL by title or topic.",
      }),
      kicker: pickLocalizedText(uiSearchPageRaw.kicker, {
        default: "Search",
        ko: "검색",
        en: "Search",
      }),
      heading: pickLocalizedText(uiSearchPageRaw.heading, {
        default: "Search all writing",
        ko: "전체 글 검색",
        en: "Search all writing",
      }),
      intro: pickLocalizedText(uiSearchPageRaw.intro, {
        default:
          "Search by title or topic, or browse categories, tags, and series.",
        ko: "제목이나 주제로 검색하거나 카테고리, 태그, 시리즈를 둘러보세요.",
        en: "Search by title or topic, or browse categories, tags, and series.",
      }),
      loading: pickLocalizedText(uiSearchPageRaw.loading, {
        default: "Preparing search…",
        ko: "검색을 준비하는 중입니다.",
        en: "Preparing search…",
      }),
      retryLoad: pickLocalizedText(uiSearchPageRaw.retryLoad, {
        default: "Reload search",
        ko: "검색 다시 불러오기",
        en: "Reload search",
      }),
      resultCountOne: pickLocalizedText(uiSearchPageRaw.resultCountOne, {
        default: "{count} result",
        ko: "{count}개 결과",
        en: "{count} result",
      }),
      resultCount: pickLocalizedText(uiSearchPageRaw.resultCount, {
        default: "{count} results",
        ko: "{count}개 결과",
        en: "{count} results",
      }),
      recoveryLabel: pickLocalizedText(uiSearchPageRaw.recoveryLabel, {
        default: "Browse without search",
        ko: "검색 없이 둘러보기",
        en: "Browse without search",
      }),
      recoveryCategories: pickLocalizedText(
        uiSearchPageRaw.recoveryCategories,
        {
          default: "Categories",
          ko: "카테고리",
          en: "Categories",
        },
      ),
      recoveryTags: pickLocalizedText(uiSearchPageRaw.recoveryTags, {
        default: "Tags",
        ko: "태그",
        en: "Tags",
      }),
      recoverySeries: pickLocalizedText(uiSearchPageRaw.recoverySeries, {
        default: "Series",
        ko: "시리즈",
        en: "Series",
      }),
      inputLabel: pickLocalizedText(uiSearchPageRaw.inputLabel, {
        default: "Search all writing by title, topic, tag, or category",
        ko: "제목, 주제, 태그 또는 카테고리로 전체 글 검색",
        en: "Search all writing by title, topic, tag, or category",
      }),
      placeholder: pickLocalizedText(uiSearchPageRaw.placeholder, {
        default: "Title, topic, tag, or category…",
        ko: "제목, 주제, 태그 또는 카테고리…",
        en: "Title, topic, tag, or category…",
      }),
      noResults: pickLocalizedText(uiSearchPageRaw.noResults, {
        default: "No results for “{query}”.",
        ko: "“{query}”에 대한 결과가 없습니다.",
        en: "No results for “{query}”.",
      }),
      error: pickLocalizedText(uiSearchPageRaw.error, {
        default: "Search couldn’t be loaded.",
        ko: "검색을 불러오지 못했습니다.",
        en: "Search couldn’t be loaded.",
      }),
      empty: pickLocalizedText(uiSearchPageRaw.empty, {
        default: "Enter a title, topic, tag, or category.",
        ko: "제목, 주제, 태그 또는 카테고리를 입력하세요.",
        en: "Enter a title, topic, tag, or category.",
      }),
    },

    mobileMenu: {
      openGlobalMenu: pickLocalizedText(uiMobileMenuRaw.openGlobalMenu, {
        default: "Open site menu",
        ko: "사이트 메뉴 열기",
        en: "Open site menu",
      }),
      closeGlobalMenu: pickLocalizedText(uiMobileMenuRaw.closeGlobalMenu, {
        default: "Close site menu",
        ko: "사이트 메뉴 닫기",
        en: "Close site menu",
      }),
      navigationLabel: pickLocalizedText(uiMobileMenuRaw.navigationLabel, {
        default: "Site navigation",
        ko: "사이트 탐색",
        en: "Site navigation",
      }),
      menuLabel: pickLocalizedText(uiMobileMenuRaw.menuLabel, {
        default: "Menu",
        ko: "메뉴",
        en: "Menu",
      }),
      sectionsAndTools: pickLocalizedText(uiMobileMenuRaw.sectionsAndTools, {
        default: "Browse the notebook",
        ko: "기록 둘러보기",
        en: "Browse the notebook",
      }),
      search: pickLocalizedText(uiMobileMenuRaw.search, {
        default: "Search",
        ko: "검색",
        en: "Search",
      }),
      language: pickLocalizedText(uiMobileMenuRaw.language, {
        default: "Language",
        ko: "언어",
        en: "Language",
      }),
      languageHelp: pickLocalizedText(uiMobileMenuRaw.languageHelp, {
        default: "Change language without leaving this page",
        ko: "지금 보고 있는 페이지에서 언어만 바꿉니다.",
        en: "Change language without leaving this page",
      }),
      theme: pickLocalizedText(uiMobileMenuRaw.theme, {
        default: "Theme",
        ko: "테마",
        en: "Theme",
      }),
      lightTheme: pickLocalizedText(uiMobileMenuRaw.lightTheme, {
        default: "Light theme",
        ko: "라이트 테마",
        en: "Light theme",
      }),
      systemTheme: pickLocalizedText(uiMobileMenuRaw.systemTheme, {
        default: "System theme",
        ko: "시스템 테마",
        en: "System theme",
      }),
      darkTheme: pickLocalizedText(uiMobileMenuRaw.darkTheme, {
        default: "Dark theme",
        ko: "다크 테마",
        en: "Dark theme",
      }),
    },
    searchSections: {
      posts: pickLocalizedText(uiSearchSectionsRaw.posts, {
        default: "Technical notes",
        ko: "기술 노트",
        en: "Technical notes",
      }),
      blog: pickLocalizedText(uiSearchSectionsRaw.blog, {
        default: "Essays & journal",
        ko: "에세이와 기록",
        en: "Essays & journal",
      }),
      til: pickLocalizedText(uiSearchSectionsRaw.til, {
        default: "TIL",
        ko: "TIL",
        en: "TIL",
      }),
    },
    taxonomySort: {
      label: pickLocalizedText(
        isPlainObject(uiTextRaw.taxonomySort)
          ? uiTextRaw.taxonomySort.label
          : undefined,
        {
          default: "Sort by",
          ko: "정렬 기준",
          en: "Sort by",
        },
      ),
      updatedDesc: pickLocalizedText(
        isPlainObject(uiTextRaw.taxonomySort)
          ? uiTextRaw.taxonomySort.updatedDesc
          : undefined,
        {
          default: "Latest update",
          ko: "업데이트순",
          en: "Latest update",
        },
      ),
      countDesc: pickLocalizedText(
        isPlainObject(uiTextRaw.taxonomySort)
          ? uiTextRaw.taxonomySort.countDesc
          : undefined,
        {
          default: "Most entries",
          ko: "글 많은 순",
          en: "Most entries",
        },
      ),
      nameAsc: pickLocalizedText(
        isPlainObject(uiTextRaw.taxonomySort)
          ? uiTextRaw.taxonomySort.nameAsc
          : undefined,
        {
          default: "Name",
          ko: "이름순",
          en: "Name",
        },
      ),
    },
    seriesPage: {
      title: pickLocalizedText(
        isPlainObject(uiTextRaw.seriesPage)
          ? uiTextRaw.seriesPage.title
          : undefined,
        {
          default: "Series",
          ko: "시리즈",
          en: "Series",
        },
      ),
      intro: pickLocalizedText(
        isPlainObject(uiTextRaw.seriesPage)
          ? uiTextRaw.seriesPage.intro
          : undefined,
        {
          default: "Posts arranged in a reading sequence.",
          ko: "차례대로 이어 읽을 수 있도록 묶은 글입니다.",
          en: "Posts arranged in a reading sequence.",
        },
      ),
      seriesCount: pickLocalizedText(
        isPlainObject(uiTextRaw.seriesPage)
          ? uiTextRaw.seriesPage.seriesCount
          : undefined,
        {
          default: "series",
          ko: "시리즈",
          en: "series",
        },
      ),
      emptyTitle: pickLocalizedText(
        isPlainObject(uiTextRaw.seriesPage)
          ? uiTextRaw.seriesPage.emptyTitle
          : undefined,
        {
          default: "No series yet",
          ko: "아직 시리즈가 없습니다",
          en: "No series yet",
        },
      ),
      emptyDescription: pickLocalizedText(
        isPlainObject(uiTextRaw.seriesPage)
          ? uiTextRaw.seriesPage.emptyDescription
          : undefined,
        {
          default:
            "Series appear here when related posts are grouped together.",
          ko: "서로 이어지는 글이 묶이면 여기에 나타납니다.",
          en: "Series appear here when related posts are grouped together.",
        },
      ),
      defaultDescription: pickLocalizedText(
        isPlainObject(uiTextRaw.seriesPage)
          ? uiTextRaw.seriesPage.defaultDescription
          : undefined,
        {
          default: "Related posts in one sequence",
          ko: "같은 흐름으로 이어지는 글",
          en: "Related posts in one sequence",
        },
      ),
      posts: pickLocalizedText(
        isPlainObject(uiTextRaw.seriesPage)
          ? uiTextRaw.seriesPage.posts
          : undefined,
        {
          default: "posts",
          ko: "개 글",
          en: "posts",
        },
      ),
      sortLabel: pickLocalizedText(
        isPlainObject(uiTextRaw.seriesPage)
          ? uiTextRaw.seriesPage.sortLabel
          : undefined,
        {
          default: "Sort by",
          ko: "정렬 기준",
          en: "Sort by",
        },
      ),
      sortTitle: pickLocalizedText(
        isPlainObject(uiTextRaw.seriesPage)
          ? uiTextRaw.seriesPage.sortTitle
          : undefined,
        {
          default: "Title A–Z",
          ko: "제목순",
          en: "Title A–Z",
        },
      ),
      sortPosts: pickLocalizedText(
        isPlainObject(uiTextRaw.seriesPage)
          ? uiTextRaw.seriesPage.sortPosts
          : undefined,
        {
          default: "Most posts",
          ko: "글 많은 순",
          en: "Most posts",
        },
      ),
    },
  };

  const homeRaw = isPlainObject(rawParams.home) ? rawParams.home : {};
  const featuredPost = toLocalizedHomeFeaturedPost(homeRaw.featuredPost);
  const home: SiteConfig["params"]["home"] = {
    ...(featuredPost ? { featuredPost } : {}),
    nowEntryCap: Math.max(1, toNumber(homeRaw.nowEntryCap) ?? 6),
  };

  const taxonomyRaw = isPlainObject(rawParams.taxonomy)
    ? rawParams.taxonomy
    : {};
  const taxonomySampleSize = toNumber(taxonomyRaw.sampleSize);
  if (
    taxonomyRaw.sampleSize !== undefined &&
    (taxonomySampleSize === undefined ||
      !Number.isSafeInteger(taxonomySampleSize) ||
      taxonomySampleSize < 0)
  ) {
    throw new Error(
      "Invalid taxonomy.sampleSize: expected a nonnegative safe integer.",
    );
  }
  if (
    taxonomyRaw.railMode !== undefined &&
    taxonomyRaw.railMode !== "inline" &&
    taxonomyRaw.railMode !== "sticky"
  ) {
    throw new Error(
      'Invalid taxonomy.railMode: expected "inline" or "sticky".',
    );
  }
  const taxonomy: NonNullable<SiteConfig["params"]["taxonomy"]> = {
    sampleSize: taxonomySampleSize ?? 6,
    showCounts: toBoolean(taxonomyRaw.showCounts) ?? true,
    railMode: taxonomyRaw.railMode === "inline" ? "inline" : "sticky",
  };

  const articleRaw = isPlainObject(rawParams.article) ? rawParams.article : {};
  const article: NonNullable<SiteConfig["params"]["article"]> = {
    relatedPostsCount: Math.max(1, toNumber(articleRaw.relatedPostsCount) ?? 5),
    related: (() => {
      const relatedRaw = isPlainObject(articleRaw.related)
        ? articleRaw.related
        : {};
      return {
        seriesWeight: Math.max(0, toNumber(relatedRaw.seriesWeight) ?? 3),
        categoryWeight: Math.max(0, toNumber(relatedRaw.categoryWeight) ?? 2),
        tagWeight: Math.max(0, toNumber(relatedRaw.tagWeight) ?? 1),
        titleWeight: Math.max(0, toNumber(relatedRaw.titleWeight) ?? 1),
        minScore: Math.max(0, toNumber(relatedRaw.minScore) ?? 2),
      };
    })(),
  };

  const aboutRaw = isPlainObject(rawParams.about) ? rawParams.about : {};
  const moduleOrder = toStringArray(aboutRaw.moduleOrder)?.filter((value) =>
    ["profile", "projects", "experiences", "skills", "body"].includes(value),
  ) ?? ["profile", "body", "projects", "experiences", "skills"];
  const about = {
    moduleOrder: moduleOrder as NonNullable<
      SiteConfig["params"]["about"]
    >["moduleOrder"],
    showLandingBody: toBoolean(aboutRaw.showLandingBody) ?? true,
    featuredLinks: toStringArray(aboutRaw.featuredLinks) ?? [
      "#projects",
      "#experiences",
      "#skills",
    ],
  };

  const assetResolutionRaw = isPlainObject(rawParams.assetResolution)
    ? rawParams.assetResolution
    : {};
  const assetResolution: AssetResolutionConfig = {
    mode:
      assetResolutionRaw.mode === "global-first"
        ? "global-first"
        : "local-first",
    globalRoots: toStringArray(assetResolutionRaw.globalRoots) ?? [
      "images",
      "media",
    ],
    allowSiblingAssets:
      toBoolean(assetResolutionRaw.allowSiblingAssets) ?? true,
  };

  const imageOptimizationRaw = isPlainObject(rawParams.imageOptimization)
    ? rawParams.imageOptimization
    : {};
  const imageOptimizationInput: ImageOptimizationConfig = {
    enabled: toBoolean(imageOptimizationRaw.enabled),
    sourceExtensions: toStringArray(imageOptimizationRaw.sourceExtensions),
    preferredFormats: toStringArray(imageOptimizationRaw.preferredFormats),
    webpQuality: toNumber(imageOptimizationRaw.webpQuality),
    webpEffort: toNumber(imageOptimizationRaw.webpEffort),
    avifQuality: toNumber(imageOptimizationRaw.avifQuality),
    avifEffort: toNumber(imageOptimizationRaw.avifEffort),
  };
  const imageOptimization = normalizeImageOptimizationConfig(
    imageOptimizationInput,
  );

  const misplacedSearchSettings = SEARCH_SETTING_KEYS.filter((key) =>
    Object.hasOwn(rawParams, key),
  );
  if (misplacedSearchSettings.length > 0) {
    throw new Error(
      `Search settings must be nested under fuseOpts: ${misplacedSearchSettings.join(", ")}`,
    );
  }
  const fuseOpts = normalizeSearchRuntimeConfig(rawParams.fuseOpts);

  const defaultThemeRaw = toStringValue(rawParams.defaultTheme);
  const defaultTheme =
    defaultThemeRaw === "light" ||
    defaultThemeRaw === "dark" ||
    defaultThemeRaw === "auto"
      ? defaultThemeRaw
      : "auto";
  const defaultLanguage = toStringValue(rawParams.defaultLanguage);
  const defaultLanguageCode = normalizeDefaultLanguage(defaultLanguage);
  const supportedLanguages = normalizeSupportedLanguages(
    toStringArray(rawParams.supportedLanguages),
    defaultLanguageCode,
  );

  const availabilityRaw = toStringValue(rawParams.availability);
  const availability: SiteConfig["params"]["availability"] =
    availabilityRaw === "available" ||
    availabilityRaw === "waitlist" ||
    availabilityRaw === "not-available"
      ? availabilityRaw
      : "not-available";

  return {
    charset: normalizeCharset(toStringValue(rawParams.charset)),
    DateFormat: toStringValue(rawParams.DateFormat),
    defaultLanguage,
    defaultLanguageCode,
    supportedLanguages,
    languageAltTitle: toStringValue(rawParams.languageAltTitle),
    author: toStringValue(rawParams.author),
    defaultTheme,
    recentPostsCount: Math.max(1, toNumber(rawParams.recentPostsCount) ?? 10),
    availability,
    uiText,
    sections: toStringArray(rawParams.sections) ?? ["blog", "til", "posts"],
    home,
    taxonomy,
    article,
    about,
    assetResolution,
    imageOptimization,
    showDefault,
    assets,
    profile,
    label,
    socialIcons,
    fuseOpts,
  };
}

function pickAnalytics(
  rawParams: Record<string, unknown>,
): SiteConfig["analytics"] {
  const analyticsRaw = isPlainObject(rawParams.analytics)
    ? rawParams.analytics
    : {};
  return {
    googleAnalyticsId: toStringValue(analyticsRaw.googleAnalyticsId) ?? "",
    siteVerificationTag: toStringValue(analyticsRaw.siteVerificationTag) ?? "",
  };
}

function pickAds(rawParams: Record<string, unknown>): SiteConfig["ads"] {
  const adsRaw = isPlainObject(rawParams.ads) ? rawParams.ads : {};
  return {
    googleAdsenseId: toStringValue(adsRaw.googleAdsenseId) ?? "",
    enabled: toBoolean(adsRaw.enabled) ?? false,
  };
}

function pickLayout(rawParams: Record<string, unknown>): SiteConfig["layout"] {
  const layoutRaw = rawParams.layout;
  if (!isPlainObject(layoutRaw)) {
    return { maxWidth: "1200px", sidebarWidth: "250px" };
  }

  const sidebarWidth = toStringValue(layoutRaw.sidebarWidth) ?? "250px";
  const tocWidth = toStringValue(layoutRaw.tocWidth);
  const gutterX = toStringValue(layoutRaw.gutterX);

  const maxWidthRaw = layoutRaw.maxWidth;
  const maxWidth = typeof maxWidthRaw === "string" ? maxWidthRaw : "1200px";

  const contentMaxWidth = toStringValue(layoutRaw.contentMaxWidth) ?? "720px";

  return {
    maxWidth,
    gutterX,
    sidebarWidth,
    tocWidth,
    contentMaxWidth,
  };
}

function toMenuItem(item: Record<string, unknown>): MenuItem | undefined {
  const localizedName = isPlainObject(item.name)
    ? toLocalizedString(item.name)
    : undefined;
  const name =
    toStringValue(item.name) ?? localizedName?.en ?? localizedName?.default;
  const url = toStringValue(item.url);
  if (!name || !url) return undefined;
  const family = toSurfacePresentationFamily(item.family);
  if (Object.hasOwn(item, "family") && !family) {
    throw new Error(
      `Invalid menu family for "${name}": expected blog, documentation, or knowledge.`,
    );
  }
  return {
    identifier: toStringValue(item.identifier),
    name,
    localizedName,
    title: toStringValue(item.title),
    url,
    weight: toNumber(item.weight),
    ...(family ? { family } : {}),
  };
}

function pickCrossLink(raw: unknown): MenuItem | undefined {
  if (raw === undefined) return undefined;
  const item = isPlainObject(raw) ? toMenuItem(raw) : undefined;
  if (!item) {
    throw new Error("Invalid menus.cross: expected a table with name and url.");
  }
  let parsed: URL;
  try {
    parsed = new URL(item.url);
  } catch {
    throw new Error(`Invalid menus.cross.url: ${item.url}`);
  }
  if (parsed.protocol !== "https:" || parsed.search || parsed.hash) {
    throw new Error(
      `Invalid menus.cross.url: expected an https URL without query or hash, got ${item.url}`,
    );
  }
  return item;
}

function pickMenus(rawMenus: Record<string, unknown>): SiteConfig["menus"] {
  const cross = pickCrossLink(rawMenus.cross);
  if (!Array.isArray(rawMenus.main)) return cross ? { cross } : undefined;

  const main: MenuItem[] = (rawMenus.main as unknown[])
    .reduce<MenuItem[]>((acc, item) => {
      if (!isPlainObject(item)) return acc;
      const menuItem = toMenuItem(item);
      if (menuItem) acc.push(menuItem);
      return acc;
    }, [])
    .sort((a, b) => (a.weight ?? 0) - (b.weight ?? 0));

  return cross ? { main, cross } : { main };
}

export function loadSiteConfig(options: LoadOptions = {}): SiteConfig {
  const env = options.env ?? resolveEnv();
  const configDir = options.configDir ?? CONFIG_ROOT;

  const defaultDir = path.join(configDir, "_default");
  const envDirName = env === "production" ? "production" : "development";
  const envDir = path.join(configDir, envDirName);

  const mainConfigDefault = loadLogicalConfig(defaultDir, "config");
  const paramsDefault = loadLogicalConfig(defaultDir, "params");
  const menusDefault = loadLogicalConfig(defaultDir, "menus");
  const attributesDefault = loadLogicalConfig(defaultDir, "attributes");

  const mainConfigEnv = loadLogicalConfig(envDir, "config");
  const paramsEnv = loadLogicalConfig(envDir, "params");
  const menusEnv = loadLogicalConfig(envDir, "menus");
  const attributesEnv = loadLogicalConfig(envDir, "attributes");

  const site = options.site ?? resolveSiteProfile();
  const siteLayerName = SITE_PROFILE_LAYERS[site];
  const loadSiteLayer = (
    logicalName: Parameters<typeof loadLogicalConfig>[1],
  ) => {
    if (!siteLayerName) return {};
    const layer = loadLogicalConfig(
      path.join(configDir, siteLayerName),
      logicalName,
    );
    assertSiteLayerScope(siteLayerName, logicalName, layer);
    return layer;
  };

  // A local environment origin (development's localhost) stays in force, so a
  // local business preview links to itself rather than the public site.
  const siteMainConfig = loadSiteLayer("config");
  if (Object.hasOwn(mainConfigEnv, "baseURL")) delete siteMainConfig.baseURL;
  const mergedMainConfig = deepMerge(
    deepMerge(mainConfigDefault, mainConfigEnv),
    siteMainConfig,
  );
  const mergedParams = deepMerge(
    deepMerge(paramsDefault, paramsEnv),
    loadSiteLayer("params"),
  );
  const mergedMenus = deepMerge(
    deepMerge(menusDefault, menusEnv),
    loadSiteLayer("menus"),
  );
  const mergedAttributes = deepMerge(
    deepMerge(attributesDefault, attributesEnv),
    loadSiteLayer("attributes"),
  );
  assertNoRetiredFrontendSettings(mergedParams, mergedAttributes, mergedMenus);
  assertEnvironmentConfigLabel(mergedParams, env);
  const attributes = pickAttributes(mergedAttributes);

  const baseURL = requireStringConfig(mergedMainConfig.baseURL, "baseURL");
  const paginate = requireNumberConfig(mergedMainConfig.paginate, "paginate");

  const title =
    toLocalizedString(mergedMainConfig.title) ||
    requireLocalizedStringConfig(mergedParams.title, "title");

  const description =
    toLocalizedString(mergedMainConfig.description) ||
    requireLocalizedStringConfig(mergedParams.description, "description");

  const buildDrafts = requireBooleanConfig(
    mergedMainConfig.buildDrafts,
    "buildDrafts",
  );
  if (buildDrafts !== (env !== "production")) {
    throw new Error(
      `Invalid buildDrafts for ${env}: expected ${env !== "production"} to match editorial selection policy.`,
    );
  }

  const giscusRaw = mergedParams.giscus;
  const giscus = isPlainObject(giscusRaw)
    ? ({
        repo: toStringValue(giscusRaw.repo) ?? "",
        repoID: toStringValue(giscusRaw.repoID) ?? "",
        category: toStringValue(giscusRaw.category) ?? "",
        categoryID: toStringValue(giscusRaw.categoryID) ?? "",
        mapping: toStringValue(giscusRaw.mapping) ?? "pathname",
        inputPosition:
          giscusRaw.inputPosition === "top" ||
          giscusRaw.inputPosition === "bottom"
            ? (giscusRaw.inputPosition as GiscusConfig["inputPosition"])
            : undefined,
      } satisfies GiscusConfig)
    : undefined;

  const normalizedGiscus =
    giscus &&
    giscus.repo &&
    giscus.repoID &&
    giscus.category &&
    giscus.categoryID
      ? giscus
      : undefined;

  const engagement = normalizeEngagement(mergedParams.engagement);

  return {
    env,
    site,
    title,
    description,
    baseURL,
    paginate,
    buildDrafts,
    attributes,
    params: pickParams(mergedParams, mergedAttributes),
    menus: pickMenus(mergedMenus),
    layout: pickLayout(mergedParams),
    analytics: pickAnalytics(mergedParams),
    ads: pickAds(mergedParams),
    giscus: normalizedGiscus,
    engagement,
  };
}

function normalizeEngagement(raw: unknown): EngagementConfig | undefined {
  if (!isPlainObject(raw)) return undefined;
  const apiBase = (toStringValue(raw.apiBase) ?? "").trim().replace(/\/+$/, "");
  if (!apiBase) return undefined;
  let parsed: URL;
  try {
    parsed = new URL(apiBase);
  } catch {
    throw new Error(`Invalid engagement.apiBase: ${apiBase}`);
  }
  if (parsed.protocol !== "https:" || parsed.search || parsed.hash) {
    throw new Error(
      `Invalid engagement.apiBase: expected an https URL without query or hash, got ${apiBase}`,
    );
  }
  const turnstileSiteKey = (toStringValue(raw.turnstileSiteKey) ?? "").trim();
  return {
    apiBase,
    ...(turnstileSiteKey ? { turnstileSiteKey } : {}),
  };
}
