"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  EditorialAdSlot as DesignSystemEditorialAdSlot,
  type EditorialAdSlotVariant,
} from "@buenhyden/design-system";
import {
  ADSENSE_CLIENT_ID,
  useAdConsent,
  watchConsentWithdrawal,
} from "./AdConsent";

export interface BlogAdSlotProps {
  variant?: EditorialAdSlotVariant;
  adSlotId?: string;
  /** Accessible name of the slot. */
  label: string;
  /** Shown until the ad script fills the slot. */
  reservedLabel: string;
  fallbackKicker: string;
  fallbackTitle: string;
  fallbackDescription: string;
  fallbackCtaLabel: string;
  fallbackCtaHref: string;
  className?: string;
}

function AdSenseLazyMount({
  activated,
  clientId,
  adSlotId,
  reservedLabel,
  onError,
}: {
  activated: boolean;
  clientId: string;
  adSlotId?: string;
  reservedLabel: string;
  onError: () => void;
}) {
  const pushedSlotKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!activated || !clientId) return;
    const slotKey = `${clientId}:${adSlotId || "auto"}`;
    if (pushedSlotKeyRef.current === slotKey) return;
    try {
      let script = document.querySelector<HTMLScriptElement>(
        'script[data-buenhyden-adsense="true"]',
      );
      if (script) {
        script.addEventListener("error", onError);
      } else {
        script = document.createElement("script");
        script.async = true;
        script.crossOrigin = "anonymous";
        script.dataset.buenhydenAdsense = "true";
        script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(clientId)}`;
        script.addEventListener("error", onError);
        // A blocked script must not look loaded, or leave requests queued, on the next page.
        script.addEventListener("error", (event) => {
          (event.currentTarget as HTMLScriptElement).remove();
          delete (window as unknown as { adsbygoogle?: unknown[] }).adsbygoogle;
        });
        document.head.appendChild(script);
        watchConsentWithdrawal();
      }
      const win = window as unknown as { adsbygoogle?: unknown[] };
      win.adsbygoogle = win.adsbygoogle || [];
      win.adsbygoogle.push({});
      pushedSlotKeyRef.current = slotKey;
    } catch {
      onError();
    }
  }, [activated, clientId, adSlotId, onError]);

  if (!activated) {
    return (
      <div className="flex h-full min-h-30 items-center justify-center font-mono text-xs text-ink-muted">
        {reservedLabel}
      </div>
    );
  }

  return (
    <ins
      className="adsbygoogle block min-h-30 w-full"
      data-ad-client={clientId}
      data-ad-slot={adSlotId || "auto"}
      data-ad-format="auto"
      data-full-width-responsive="true"
    />
  );
}

/**
 * CLS-safe Google AdSense slot (`src/components/EditorialAdSlot.tsx`):
 * - Delegates `IntersectionObserver` (`250px` lazy activation) and CLS-safe
 *   `min-height` reservation to `@buenhyden/design-system`'s `<EditorialAdSlot />`
 *   via `adRenderSlot` and `minHeightClass`.
 * - Loads AdSense only when `NEXT_PUBLIC_ADSENSE_CLIENT_ID` is configured and the
 *   visitor has consented; falls back cleanly to editorial series recommendation when
 *   unset, not consented or blocked.
 */
export function BlogEditorialAdSlot({
  variant = "article-footer",
  adSlotId,
  label,
  reservedLabel,
  fallbackKicker,
  fallbackTitle,
  fallbackDescription,
  fallbackCtaLabel,
  fallbackCtaHref,
  className = "",
}: BlogAdSlotProps) {
  // Render the ad slot only after hydration. v1.2.0 needed this to avoid a hydration
  // mismatch; v2 starts inactive on both sides, so the gate can be removed later.
  const [hydrated, setHydrated] = useState(false);
  const [adFailed, setAdFailed] = useState(!ADSENSE_CLIENT_ID);

  useEffect(() => {
    setHydrated(true);
  }, []);

  const handleAdError = useCallback(() => {
    setAdFailed(true);
  }, []);

  const minHeightClass =
    variant === "article-sidebar" || variant === "sidebar-companion"
      ? "min-h-62.5" // 250px, the sidebar reservation in DESIGN.md
      : "min-h-ad-slot";

  const consented = useAdConsent();
  const useAdSense = Boolean(ADSENSE_CLIENT_ID) && consented && !adFailed;

  return (
    <div
      className={`${minHeightClass} ${className}`}
      data-ad-mode={useAdSense ? "adsense-lazy" : "editorial-fallback"}
    >
      {hydrated ? (
        <DesignSystemEditorialAdSlot
          variant={variant}
          minHeightClass={minHeightClass}
          ariaLabel={label}
          kicker={fallbackKicker}
          title={fallbackTitle}
          description={fallbackDescription}
          ctaLabel={fallbackCtaLabel}
          ctaHref={fallbackCtaHref}
          tone="house"
          adRenderSlot={
            useAdSense
              ? (activated) => (
                  <AdSenseLazyMount
                    activated={activated}
                    clientId={ADSENSE_CLIENT_ID}
                    adSlotId={adSlotId}
                    reservedLabel={reservedLabel}
                    onError={handleAdError}
                  />
                )
              : undefined
          }
        />
      ) : (
        <aside
          data-ds-block="editorial-ad"
          aria-label={label}
          className={`flex ${minHeightClass} w-full flex-col justify-between gap-3 rounded-2xl border border-rim bg-canvas-subtle/50 p-5 shadow-none`}
        >
          <div
            aria-hidden="true"
            className="flex h-full w-full items-center justify-between"
          >
            <span className="font-mono text-xs text-ink-muted">
              {fallbackKicker}
            </span>
          </div>
        </aside>
      )}
    </div>
  );
}
