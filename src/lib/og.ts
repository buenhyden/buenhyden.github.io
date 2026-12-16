import fs from "fs";
import path from "path";

/**
 * Resolves the absolute URL for a pre-generated OG image.
 *
 * OG images are produced by `scripts/build/generate-og-images.mjs` during prebuild
 * and saved to `public/og/{urlPath}.png`. This helper checks file existence
 * at build time and returns the full absolute URL if available.
 *
 * @param urlPath - The canonical URL path of the post (e.g. "/posts/foo/bar/")
 * @param baseURL  - The site base URL (e.g. "https://example.com/")
 * @returns absolute image URL or null if the file was not generated
 */
export function resolveOgImageUrl(
  urlPath: string,
  baseURL: string,
): { url: string; width: number; height: number } | null {
  const normalized = urlPath.replace(/^\/|\/$/g, ""); // strip leading/trailing slash
  if (!normalized) return null;

  const pngPath = path.join(process.cwd(), "public", "og", normalized + ".png");
  if (!fs.existsSync(pngPath)) return null;

  const base = baseURL.replace(/\/$/, "");
  return {
    url: `${base}/og/${normalized}.png`,
    width: 1200,
    height: 630,
  };
}
