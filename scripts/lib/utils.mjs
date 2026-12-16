import { CONFIG_ROOT } from "./workspace/repository-layout.mjs";
import fs from "fs";
import path from "path";

// Minimal, dependency-free reader for top-level TOML string keys.
// Scope: the comment-free string values this repo's config layer uses
// (e.g. `baseURL`). Table sections are skipped; this is intentionally not a
// general TOML parser (web/src/lib/config holds the full typed loader).
function readTopLevelTomlString(filePath, key) {
  if (!fs.existsSync(filePath)) return undefined;
  const raw = fs.readFileSync(filePath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const stripped = line.replace(/#.*$/, "").trim();
    if (stripped.length === 0 || stripped.startsWith("[")) continue;
    const match = stripped.match(/^([A-Za-z0-9_]+)\s*=\s*"([^"]*)"\s*$/);
    if (match && match[1] === key) return match[2];
  }
  return undefined;
}

let cachedSiteConfig;

/**
 * Canonical public-site identity derived from `config/_default/config.toml`.
 * SSOT for baseURL/host/siteKey across build-time scripts so the public origin
 * is never hardcoded per script.
 *
 * @returns {{ baseUrl: string, host: string, siteKey: string }}
 */
export function getSiteConfig() {
  if (cachedSiteConfig) return cachedSiteConfig;
  const configPath = path.join(CONFIG_ROOT, "_default", "config.toml");
  const baseUrl = readTopLevelTomlString(configPath, "baseURL");
  if (!baseUrl) {
    throw new Error(`Missing required config value: baseURL in ${configPath}`);
  }
  const host = new URL(baseUrl).hostname;
  const siteKey = host.split(".")[0];
  cachedSiteConfig = { baseUrl, host, siteKey };
  return cachedSiteConfig;
}

/** The site's default language (`defaultLanguage` in `_default/params.toml`, else "ko"). */
export function getDefaultLanguage() {
  return (
    readTopLevelTomlString(
      path.join(CONFIG_ROOT, "_default", "params.toml"),
      "defaultLanguage",
    ) ?? "ko"
  );
}
