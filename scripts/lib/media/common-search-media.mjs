/** Common art is an explicit Search-only scope, never a null identity wildcard. */
export function commonSearchScopeKeys(scope, { forms, areas }) {
  if (
    !scope ||
    typeof scope !== "object" ||
    Array.isArray(scope) ||
    Object.keys(scope).sort().join(",") !== "key,kind,locales,surface" ||
    scope.surface !== "search" ||
    !["area", "form"].includes(scope.kind) ||
    !(scope.kind === "area" ? areas : forms).includes(scope.key) ||
    !Array.isArray(scope.locales) ||
    !scope.locales.length ||
    scope.locales.some((locale) => !["en", "ko"].includes(locale)) ||
    new Set(scope.locales).size !== scope.locales.length
  ) {
    throw new TypeError("Invalid common Search media scope.");
  }
  return [...scope.locales]
    .sort()
    .map((locale) =>
      JSON.stringify([scope.surface, scope.kind, scope.key, locale]),
    );
}

export function selectCommonSearchMedia(input, records) {
  if (input.surface !== "search") return null;
  for (const [kind, key] of [
    ["area", input.primaryArea],
    ["form", input.form],
  ]) {
    if (!key) continue;
    const selected = records.find(
      ({ registration: { scope } }) =>
        scope?.surface === "search" &&
        scope.kind === kind &&
        scope.key === key &&
        scope.locales.includes(input.locale),
    );
    if (selected) return selected;
  }
  return null;
}

/** Public result media contains no registration or source identity. */
export function projectPublicThumbnail(media, origin) {
  if (
    !media ||
    typeof media.src !== "string" ||
    !/^\/(?:images|media)\/[^\s\\%?#]+\.(?:webp|avif|png|jpe?g)$/u.test(
      media.src,
    ) ||
    media.src.includes("..") ||
    media.src.includes("/thumbnails/") ||
    /\p{Cc}/u.test(media.src) ||
    !Number.isInteger(media.width) ||
    media.width <= 0 ||
    !Number.isInteger(media.height) ||
    media.height <= 0 ||
    typeof media.alt !== "string" ||
    !["decorative", "informative"].includes(media.semanticRole) ||
    (media.semanticRole === "decorative"
      ? media.alt !== ""
      : !media.alt.trim()) ||
    !["authored", "registered"].includes(origin)
  )
    throw new TypeError("Invalid public Search thumbnail.");
  return {
    src: media.src,
    width: media.width,
    height: media.height,
    alt: media.alt,
    semanticRole: media.semanticRole,
    origin,
  };
}
