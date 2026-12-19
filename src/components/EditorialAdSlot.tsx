"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  EditorialAdSlot as DesignSystemEditorialAdSlot,
  type EditorialAdSlotVariant,
} from "@buenhyden/design-system";

export interface BlogAdSlotProps {
  variant?: EditorialAdSlotVariant;
  adSlotId?: string;
  fallbackKicker: string;
  fallbackTitle: string;
  fallbackDescription: string;
  fallbackCtaLabel: string;
  fallbackCtaHref: string;
  className?: string;
}

const ADSENSE_CLIENT_ID =
  process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID?.trim() || "";

/**
 * CLS-safe Google AdSense slot (`src/components/EditorialAdSlot.tsx`):
 * - Reserves fixed `min-height` container so CLS = 0.
 * - Lazily observes visibility via `IntersectionObserver` (`rootMargin: '250px'`).
 * - Loads AdSense only when `NEXT_PUBLIC_ADSENSE_CLIENT_ID` is configured; falls back
 *   cleanly to editorial series recommendation when unset or blocked.
 */
export function BlogEditorialAdSlot({
  variant = "article-footer",
  adSlotId,
  fallbackKicker,
  fallbackTitle,
  fallbackDescription,
  fallbackCtaLabel,
  fallbackCtaHref,
  className = "",
}: BlogAdSlotProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(false);
  const [adFailed, setAdFailed] = useState(!ADSENSE_CLIENT_ID);

  useEffect(() => {
    if (!ADSENSE_CLIENT_ID || adFailed || inView) return;
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "250px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [adFailed, inView]);

  useEffect(() => {
    if (!inView || !ADSENSE_CLIENT_ID || adFailed) return;
    try {
      const existing = document.querySelector<HTMLScriptElement>(
        'script[data-buenhyden-adsense="true"]',
      );
      if (!existing) {
        const script = document.createElement("script");
        script.async = true;
        script.crossOrigin = "anonymous";
        script.dataset.buenhydenAdsense = "true";
        script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(ADSENSE_CLIENT_ID)}`;
        script.onerror = () => setAdFailed(true);
        document.head.appendChild(script);
      }
      const win = window as unknown as { adsbygoogle?: unknown[] };
      win.adsbygoogle = win.adsbygoogle || [];
      win.adsbygoogle.push({});
    } catch {
      setAdFailed(true);
    }
  }, [inView, adFailed]);

  const minHeightClass =
    variant === "article-sidebar" || variant === "sidebar-companion"
      ? "min-h-[250px]"
      : "min-h-[160px]";

  if (!ADSENSE_CLIENT_ID || adFailed) {
    return (
      <div
        className={`${minHeightClass} ${className}`}
        data-ad-mode="editorial-fallback"
      >
        <DesignSystemEditorialAdSlot
          variant={variant}
          kicker={fallbackKicker}
          title={fallbackTitle}
          description={fallbackDescription}
          ctaLabel={fallbackCtaLabel}
          ctaHref={fallbackCtaHref}
          tone="house"
        />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      data-ds-block="editorial-ad"
      data-ad-mode="adsense-lazy"
      className={`${minHeightClass} w-full rounded-2xl border border-rim bg-canvas-subtle/50 p-4 ${className}`}
    >
      {inView ? (
        <ins
          className="adsbygoogle block w-full"
          style={{ display: "block", minHeight: "120px" }}
          data-ad-client={ADSENSE_CLIENT_ID}
          data-ad-slot={adSlotId || "auto"}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      ) : (
        <div className="flex h-full min-h-[120px] items-center justify-center font-mono text-xs text-ink-muted">
          Sponsored slot reserved
        </div>
      )}
    </div>
  );
}
