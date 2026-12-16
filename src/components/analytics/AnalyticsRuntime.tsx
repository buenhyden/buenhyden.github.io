"use client";

import {
  bootstrapAnalytics,
  getStoredConsentState,
  setStoredConsentState,
  trackPageView,
  type ConsentState,
  updateConsent,
} from "@/lib/analytics/gtag";
import { useLanguage } from "@/components/layout/LanguageContext";
import Script from "next/script";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

interface AnalyticsRuntimeProps {
  measurementId?: string;
  adsensePublisherId?: string;
  adsEnabled?: boolean;
}

export function AnalyticsRuntime({
  measurementId,
  adsensePublisherId,
  adsEnabled = false,
}: AnalyticsRuntimeProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { language } = useLanguage();
  const [consentUndecided, setConsentUndecided] = useState<boolean>(() => {
    return getStoredConsentState() === null;
  });
  const [consentState, setConsentState] = useState<ConsentState>(() => {
    return getStoredConsentState() ?? "denied";
  });
  const [panelOpen, setPanelOpen] = useState<boolean>(false);
  const lastTrackedPathRef = useRef<string>("");
  const settingsButtonRef = useRef<HTMLButtonElement>(null);
  const consentGranted = !consentUndecided && consentState === "granted";
  const analyticsAllowed = consentGranted && Boolean(measurementId);
  const adsAllowed =
    consentGranted && adsEnabled && Boolean(adsensePublisherId);
  const hasConsentControlledVendor = Boolean(
    measurementId || (adsEnabled && adsensePublisherId),
  );
  const isKo = language === "ko";
  const copy = isKo
    ? {
        privacy: "개인정보 설정",
        review: "확인 필요",
        dialogLabel: "분석 및 광고 동의",
        title: "분석 및 광고 설정",
        description:
          "이 사이트는 선택한 경우에만 Google Analytics와 AdSense를 불러옵니다.",
        current: "현재 선택",
        granted: "허용",
        denied: "거부",
        allow: "허용",
        deny: "거부",
        close: "닫기",
      }
    : {
        privacy: "Privacy settings",
        review: "Review",
        dialogLabel: "Analytics and ads consent",
        title: "Analytics & Ads Settings",
        description:
          "This site loads Google Analytics and AdSense only when you allow them.",
        current: "Current choice",
        granted: "Allowed",
        denied: "Denied",
        allow: "Allow",
        deny: "Deny",
        close: "Close",
      };

  const pathWithQuery = useMemo(() => {
    const qs = searchParams.toString();
    return qs.length > 0 ? `${pathname}?${qs}` : pathname;
  }, [pathname, searchParams]);

  useEffect(() => {
    if (!analyticsAllowed || !measurementId) return;
    bootstrapAnalytics(measurementId);
    updateConsent("granted");
  }, [analyticsAllowed, measurementId]);

  useEffect(() => {
    if (!analyticsAllowed || !measurementId) return;
    if (!pathWithQuery) return;
    if (lastTrackedPathRef.current === pathWithQuery) return;

    trackPageView(pathWithQuery);
    lastTrackedPathRef.current = pathWithQuery;
  }, [analyticsAllowed, measurementId, pathWithQuery]);

  const closePanel = () => {
    settingsButtonRef.current?.focus();
    setPanelOpen(false);
  };

  const handleConsentSelection = (nextState: ConsentState) => {
    if (nextState === "denied" && consentState === "granted" && measurementId) {
      updateConsent("denied");
    }
    setStoredConsentState(nextState);
    setConsentState(nextState);
    setConsentUndecided(false);
    if (nextState === "denied") {
      lastTrackedPathRef.current = "";
    }
    closePanel();
  };

  if (!hasConsentControlledVendor) return null;

  return (
    <>
      {analyticsAllowed && measurementId ? (
        <Script
          id="google-tag-manager"
          src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
          strategy="afterInteractive"
        />
      ) : null}
      {adsAllowed && adsensePublisherId ? (
        <Script
          id="google-adsense"
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsensePublisherId}`}
          strategy="lazyOnload"
          crossOrigin="anonymous"
        />
      ) : null}
      <button
        ref={settingsButtonRef}
        type="button"
        onClick={() => setPanelOpen((current) => !current)}
        onKeyDown={(event) => {
          if (panelOpen && event.key === "Escape") {
            event.stopPropagation();
            closePanel();
          }
        }}
        aria-expanded={panelOpen}
        aria-controls="analytics-consent-panel"
        className="inline-flex min-h-11 items-center gap-2 px-3 text-sm font-medium text-foreground/70 transition-colors hover:text-primary-strong focus-ring"
      >
        {copy.privacy}
        {consentUndecided && (
          <span className="rounded-lg border border-primary/45 bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary-strong">
            {copy.review}
          </span>
        )}
      </button>

      {panelOpen && (
        <section
          id="analytics-consent-panel"
          role="dialog"
          aria-modal="false"
          aria-label={copy.dialogLabel}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.stopPropagation();
              closePanel();
            }
          }}
          className="fixed right-4 bottom-16 z-[120] w-[min(21rem,calc(100vw-2rem))] rounded-lg border border-border bg-card/96 p-4"
        >
          <h2 className="text-sm font-semibold">{copy.title}</h2>
          <p className="mt-2 text-xs text-muted-foreground">
            {copy.description}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            {copy.current}:{" "}
            <span className="font-semibold text-foreground">
              {copy[consentState]}
            </span>
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleConsentSelection("granted")}
              className="inline-flex min-h-11 items-center rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground focus-ring"
            >
              {copy.allow}
            </button>
            <button
              type="button"
              onClick={() => handleConsentSelection("denied")}
              className="inline-flex min-h-11 items-center rounded-lg border border-border bg-muted px-3 py-1.5 text-xs font-semibold text-foreground focus-ring"
            >
              {copy.deny}
            </button>
            <button
              type="button"
              onClick={closePanel}
              className="inline-flex min-h-11 items-center rounded-lg border border-transparent px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground focus-ring"
            >
              {copy.close}
            </button>
          </div>
        </section>
      )}
    </>
  );
}
