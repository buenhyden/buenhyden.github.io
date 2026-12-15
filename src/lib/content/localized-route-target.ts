import type { LanguageCode } from "@/lib/config/site-config";

export interface LocalizedRouteAvailabilityEntry {
  section: string;
  locales: Partial<Record<LanguageCode, string>>;
}

export interface LocalizedRouteAvailability {
  schemaVersion: 1;
  defaultLanguage: LanguageCode;
  routes: Record<string, LocalizedRouteAvailabilityEntry>;
}

export type LocalizedRouteTarget =
  | { status: "available"; href: string; section: string }
  | { status: "missing"; href: string; section: string };

function normalizeRoutePath(value: string): string {
  const pathname = value.split(/[?#]/, 1)[0] || "/";
  const withLeadingSlash = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return withLeadingSlash === "/" ? "/" : `${withLeadingSlash.replace(/\/+$/g, "")}/`;
}

export function sectionFallbackHref(
  section: string,
  language: LanguageCode,
  defaultLanguage: LanguageCode,
): string {
  const normalizedSection = section.replace(/^\/+|\/+$/g, "") || "";
  const prefix = language === defaultLanguage ? "" : `/${language}`;
  return normalizedSection ? `${prefix}/${normalizedSection}/` : `${prefix}/`;
}

function inferSection(pathname: string): string {
  const segments = pathname.split("/").filter(Boolean);
  const first = segments[0];
  return first === "ko" || first === "en" ? (segments[1] ?? "") : (first ?? "");
}

/** Resolve the server-produced availability DTO without reading source files. */
export function resolveLocalizedRouteTarget(
  availability: LocalizedRouteAvailability,
  pathname: string,
  targetLanguage: LanguageCode,
): LocalizedRouteTarget {
  const normalizedPathname = normalizeRoutePath(pathname);
  const entry = Object.values(availability.routes).find((candidate) =>
    Object.values(candidate.locales).some(
      (localizedPath) => localizedPath && normalizeRoutePath(localizedPath) === normalizedPathname,
    ),
  );
  const section = entry?.section ?? inferSection(pathname);
  const localizedPath = entry?.locales[targetLanguage];
  if (localizedPath) return { status: "available", href: localizedPath, section };
  return {
    status: "missing",
    href: sectionFallbackHref(section, targetLanguage, availability.defaultLanguage),
    section,
  };
}
