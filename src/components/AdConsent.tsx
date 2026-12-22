"use client";

import React, { useId, useSyncExternalStore } from "react";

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
    if (granted) window.localStorage.setItem(CONSENT_KEY, "granted");
    // Removing, unlike writing, also works when storage is full.
    else window.localStorage.removeItem(CONSENT_KEY);
  } catch {
    // Consent that cannot be stored is not consent.
  }
  window.dispatchEvent(new Event(CONSENT_EVENT));
}

function reloadIfWithdrawn() {
  if (
    !readConsent() &&
    document.querySelector('script[data-buenhyden-adsense="true"]')
  ) {
    window.location.reload();
  }
}

/**
 * Call when the ad script is added. A script that already ran cannot be unloaded, so
 * withdrawal here, in another tab or before a back/forward restore needs a fresh page.
 */
export function watchConsentWithdrawal() {
  for (const type of [CONSENT_EVENT, "storage", "pageshow"]) {
    window.addEventListener(type, reloadIfWithdrawn);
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
  const hintId = useId();
  if (!ADSENSE_CLIENT_ID) return null;

  return (
    <section className="rounded-xl border border-rim bg-canvas-subtle/50 p-4 sm:p-5">
      <h3 className="break-keep text-sm font-semibold text-ink">{title}</h3>
      <label className="mt-1.5 flex min-h-11 cursor-pointer items-center gap-3 text-sm text-ink">
        <input
          type="checkbox"
          className="h-5 w-5 shrink-0 accent-accent"
          aria-describedby={hintId}
          checked={granted}
          onChange={(event) => saveConsent(event.target.checked)}
        />
        {label}
      </label>
      <p
        id={hintId}
        className="mt-1.5 text-xs leading-relaxed text-ink-secondary"
      >
        {hint}
      </p>
    </section>
  );
}
