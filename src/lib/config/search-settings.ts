export type SearchField =
  "title" | "urlPath" | "description" | "content" | "tags" | "categories";

/** Public search options only; omitted values retain the pure engine defaults. */
export type SearchRuntimeConfig = {
  isCaseSensitive?: boolean;
  shouldSort?: boolean;
  location?: number;
  distance?: number;
  threshold?: number;
  minMatchCharLength?: number;
  keys?: readonly SearchField[];
  limit?: number;
};

export const SEARCH_SETTING_KEYS = [
  "isCaseSensitive",
  "shouldSort",
  "location",
  "distance",
  "threshold",
  "minMatchCharLength",
  "keys",
  "limit",
] as const;
const supported: ReadonlySet<string> = new Set(SEARCH_SETTING_KEYS);
const fields: readonly string[] = [
  "title",
  "urlPath",
  "description",
  "content",
  "tags",
  "categories",
];

/** Shared by the Node configuration loader and the browser engine. No I/O. */
export function normalizeSearchRuntimeConfig(
  raw: unknown,
): SearchRuntimeConfig {
  if (raw === undefined) return {};
  if (
    !raw ||
    typeof raw !== "object" ||
    Array.isArray(raw) ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(raw))
  )
    throw new TypeError("Invalid fuseOpts: expected an object");
  const input = raw as Record<string, unknown>;
  for (const key of Object.keys(input))
    if (!supported.has(key))
      throw new TypeError(`Invalid fuseOpts.${key}: unsupported option`);
  const result: SearchRuntimeConfig = {};
  for (const key of ["isCaseSensitive", "shouldSort"] as const) {
    if (!Object.hasOwn(input, key)) continue;
    if (typeof input[key] !== "boolean")
      throw new TypeError(`Invalid fuseOpts.${key}: expected a boolean`);
    result[key] = input[key];
  }
  for (const key of [
    "location",
    "distance",
    "minMatchCharLength",
    "limit",
  ] as const) {
    if (!Object.hasOwn(input, key)) continue;
    const value = input[key];
    if (
      typeof value !== "number" ||
      !Number.isSafeInteger(value) ||
      value < (key === "limit" ? 1 : 0)
    )
      throw new TypeError(
        `Invalid fuseOpts.${key}: expected ${key === "limit" ? "a positive" : "a nonnegative"} safe integer`,
      );
    result[key] = value;
  }
  if (Object.hasOwn(input, "threshold")) {
    const value = input.threshold;
    if (
      typeof value !== "number" ||
      !Number.isFinite(value) ||
      value < 0 ||
      value > 1
    )
      throw new TypeError(
        "Invalid fuseOpts.threshold: expected a number between 0 and 1",
      );
    result.threshold = value;
  }
  if (Object.hasOwn(input, "keys")) {
    if (!Array.isArray(input.keys) || !input.keys.length)
      throw new TypeError(
        "Invalid fuseOpts.keys: expected nonempty direct search fields",
      );
    const keys = input.keys.map((field: unknown) => {
      // Explicit compatibility with the active Hugo-era TOML spellings.
      const key =
        field === "permalink"
          ? "urlPath"
          : field === "summary"
            ? "description"
            : field;
      if (typeof key !== "string" || !fields.includes(key))
        throw new TypeError(
          "Invalid fuseOpts.keys: unsupported direct search field",
        );
      return key as SearchField;
    });
    if (new Set(keys).size !== keys.length)
      throw new TypeError("Invalid fuseOpts.keys: duplicate search field");
    result.keys = keys;
  }
  return result;
}
