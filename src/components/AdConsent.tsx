"use client";

import React, { useSyncExternalStore } from "react";

export const ADSENSE_CLIENT_ID =
  process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID?.trim() || "";

const CONSENT_KEY = "buenhyden-consent";
const CONSENT_EVENT = "buenhyden-consent-change";

/** Anything but a stored "granted", including blocked storage, means no consent. */
function readConsent() {
  try {
    return window.localStorage.getItem(CONSENT_KEY) === "granted";
  } catch {
    return false;
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CONSENT_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CONSENT_EVENT, onChange);
  };
}

export function useAdConsent() {
  return useSyncExternalStore(subscribe, readConsent, () => false);
}

function saveConsent(granted: boolean) {
  try {
    window.localStorage.setItem(CONSENT_KEY, granted ? "granted" : "denied");
  } catch {
    // Blocked storage keeps the choice at "no consent".
  }
  window.dispatchEvent(new Event(CONSENT_EVENT));
  // A script that already ran cannot be unloaded, so withdrawal needs a fresh page.
  if (
    !granted &&
    document.querySelector('script[data-buenhyden-adsense="true"]')
  ) {
    window.location.reload();
  }
}

/** Consent choice for ads. Renders nothing while ads are not configured. */
export function AdConsentControl({
  title,
  label,
  hint,
}: {
  title: string;
  label: string;
  hint: string;
}) {
  const granted = useAdConsent();
  if (!ADSENSE_CLIENT_ID) return null;

  return (
    <section className="rounded-xl border border-rim bg-canvas-subtle/50 p-4 sm:p-5">
      <h3 className="break-keep text-sm font-semibold text-ink">{title}</h3>
      <label className="mt-1.5 flex min-h-11 cursor-pointer items-center gap-3 text-sm text-ink">
        <input
          type="checkbox"
          className="h-5 w-5 shrink-0 accent-accent"
          checked={granted}
          onChange={(event) => saveConsent(event.target.checked)}
        />
        {label}
      </label>
      <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
        {hint}
      </p>
    </section>
  );
}
