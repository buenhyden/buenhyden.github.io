export type ConsentState = "granted" | "denied";

export type CoreEventParams = Record<
  string,
  string | number | boolean | null | undefined
>;

const CONSENT_STORAGE_KEY = "site-ga-consent-v1";

let initializedMeasurementId: string | null = null;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

function canUseBrowser(): boolean {
  return typeof window !== "undefined";
}

function ensureGtagBridge() {
  if (!canUseBrowser()) return;
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== "function") {
    window.gtag = (...args: unknown[]) => {
      window.dataLayer?.push(args);
    };
  }
}

function callGtag(...args: unknown[]) {
  if (!canUseBrowser()) return;
  ensureGtagBridge();
  window.gtag?.(...args);
}

function toConsentPayload(state: ConsentState) {
  return {
    ad_storage: state,
    analytics_storage: state,
    ad_user_data: state,
    ad_personalization: state,
  };
}

export function getStoredConsentState(): ConsentState | null {
  if (!canUseBrowser()) return null;
  const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
  if (raw === "granted" || raw === "denied") return raw;
  return null;
}

export function setStoredConsentState(state: ConsentState) {
  if (!canUseBrowser()) return;
  window.localStorage.setItem(CONSENT_STORAGE_KEY, state);
}

export function bootstrapAnalytics(measurementId: string) {
  if (!measurementId) return;
  if (initializedMeasurementId === measurementId) return;

  ensureGtagBridge();
  callGtag("consent", "default", toConsentPayload("denied"));
  callGtag("js", new Date());
  callGtag("config", measurementId, { send_page_view: false });
  initializedMeasurementId = measurementId;
}

export function updateConsent(state: ConsentState) {
  callGtag("consent", "update", toConsentPayload(state));
}

export function trackPageView(path: string) {
  if (!initializedMeasurementId || !canUseBrowser()) return;
  const pageLocation = new URL(path, window.location.origin).toString();
  callGtag("event", "page_view", {
    page_title: document.title,
    page_path: path,
    page_location: pageLocation,
  });
}

export function trackEvent(eventName: string, params: CoreEventParams = {}) {
  if (!initializedMeasurementId) return;
  callGtag("event", eventName, params);
}
