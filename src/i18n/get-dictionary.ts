import type { LocaleCode } from "@/lib/content-loader";
import type { BlogDictionary } from "./types";

/**
 * Loads ONLY the active locale dictionary (`ko` OR `en`) per route so the opposite
 * language dictionary is never shipped unnecessarily to the active locale's page.
 */
export async function getDictionary(
  locale: LocaleCode,
): Promise<BlogDictionary> {
  if (locale === "en") {
    const mod = await import("./en");
    return mod.enDictionary;
  }
  const mod = await import("./ko");
  return mod.koDictionary;
}
