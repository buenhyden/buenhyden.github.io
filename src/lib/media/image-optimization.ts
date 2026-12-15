import type { ImageOptimizationConfig } from "../config/site-config";

export const DEFAULT_IMAGE_OPTIMIZATION_CONFIG: Required<ImageOptimizationConfig> =
  {
    enabled: true,
    sourceExtensions: ["png", "jpg", "jpeg"],
    preferredFormats: ["avif", "webp"],
    webpQuality: 80,
    webpEffort: 6,
    avifQuality: 65,
    avifEffort: 4,
  };

function normalizeExtensions(
  values: string[] | undefined,
  fallback: string[],
): string[] {
  const source = Array.isArray(values) ? values : fallback;
  const normalized = source
    .filter((value) => typeof value === "string")
    .map((value) => value.trim().toLowerCase().replace(/^\./, ""))
    .filter((value) => value.length > 0);
  return Array.from(new Set(normalized));
}

function clampNumber(value: number | undefined, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.max(1, Math.floor(value));
}

export function normalizeImageOptimizationConfig(
  config?: ImageOptimizationConfig,
): Required<ImageOptimizationConfig> {
  return {
    enabled:
      typeof config?.enabled === "boolean"
        ? config.enabled
        : DEFAULT_IMAGE_OPTIMIZATION_CONFIG.enabled,
    sourceExtensions: normalizeExtensions(
      config?.sourceExtensions,
      DEFAULT_IMAGE_OPTIMIZATION_CONFIG.sourceExtensions,
    ),
    preferredFormats: normalizeExtensions(
      config?.preferredFormats,
      DEFAULT_IMAGE_OPTIMIZATION_CONFIG.preferredFormats,
    ),
    webpQuality: clampNumber(
      config?.webpQuality,
      DEFAULT_IMAGE_OPTIMIZATION_CONFIG.webpQuality,
    ),
    webpEffort: clampNumber(
      config?.webpEffort,
      DEFAULT_IMAGE_OPTIMIZATION_CONFIG.webpEffort,
    ),
    avifQuality: clampNumber(
      config?.avifQuality,
      DEFAULT_IMAGE_OPTIMIZATION_CONFIG.avifQuality,
    ),
    avifEffort: clampNumber(
      config?.avifEffort,
      DEFAULT_IMAGE_OPTIMIZATION_CONFIG.avifEffort,
    ),
  };
}

function isExternalSrc(src: string): boolean {
  return (
    /^([a-z][a-z0-9+.-]*:)?\/\//i.test(src) ||
    src.startsWith("data:") ||
    src.startsWith("blob:")
  );
}

function splitSrcSuffix(src: string): { pathname: string; suffix: string } {
  const queryOrHashIndex = src.search(/[?#]/);
  if (queryOrHashIndex === -1) {
    return { pathname: src, suffix: "" };
  }
  return {
    pathname: src.slice(0, queryOrHashIndex),
    suffix: src.slice(queryOrHashIndex),
  };
}

function getExtension(pathname: string): string {
  const lastSlash = pathname.lastIndexOf("/");
  const lastDot = pathname.lastIndexOf(".");
  if (lastDot <= lastSlash) return "";
  return pathname.slice(lastDot + 1).toLowerCase();
}

function replaceExtension(pathname: string, nextExt: string): string {
  const lastSlash = pathname.lastIndexOf("/");
  const lastDot = pathname.lastIndexOf(".");
  if (lastDot <= lastSlash) return pathname;
  return `${pathname.slice(0, lastDot)}.${nextExt}`;
}

function isConvertibleSource(
  src: string,
  cfg: Required<ImageOptimizationConfig>,
): boolean {
  if (!cfg.enabled || isExternalSrc(src)) return false;

  const { pathname } = splitSrcSuffix(src);
  const ext = getExtension(pathname);
  if (!ext) return false;

  const isSource = cfg.sourceExtensions.includes(ext);
  const isPreferred = cfg.preferredFormats.includes(ext);

  return isSource || isPreferred;
}

export function getPreferredImageSrc(
  src: string,
  cfg: ImageOptimizationConfig,
): string {
  const normalized = normalizeImageOptimizationConfig(cfg);
  if (!isConvertibleSource(src, normalized)) return src;

  const preferred = normalized.preferredFormats[0];
  if (!preferred) return src;

  const { pathname, suffix } = splitSrcSuffix(src);
  const currentExt = getExtension(pathname);
  if (!currentExt || currentExt === preferred) return src;

  return `${replaceExtension(pathname, preferred)}${suffix}`;
}

export function buildPictureSources(
  src: string,
  cfg: ImageOptimizationConfig,
): { srcSet: string; type: string }[] {
  const normalized = normalizeImageOptimizationConfig(cfg);
  if (!isConvertibleSource(src, normalized)) return [];

  const { pathname, suffix } = splitSrcSuffix(src);
  const currentExt = getExtension(pathname);
  if (!currentExt) return [];

  return normalized.preferredFormats
    .filter((format) => format !== currentExt)
    .map((format) => ({
      srcSet: `${replaceExtension(pathname, format)}${suffix}`,
      type: format === "jpg" ? "image/jpeg" : `image/${format}`,
    }));
}
