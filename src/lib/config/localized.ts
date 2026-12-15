import type { LanguageCode, LocalizedString } from "@/lib/config/site-config";

export function getLocalizedString(
  value: LocalizedString,
  language: LanguageCode | string,
): string {
  if (language === "ko" || language === "en") {
    return value[language] ?? value.default;
  }
  return value.default;
}

export function interpolateLocalizedText(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(
    /\{([A-Za-z][A-Za-z0-9_]*)\}/g,
    (placeholder, key: string) =>
      Object.prototype.hasOwnProperty.call(values, key)
        ? String(values[key])
        : placeholder,
  );
}

export function interpolateLocalizedCount(
  one: LocalizedString,
  other: LocalizedString,
  language: LanguageCode | string,
  count: number,
): string {
  return interpolateLocalizedText(
    getLocalizedString(count === 1 ? one : other, language),
    { count },
  );
}
