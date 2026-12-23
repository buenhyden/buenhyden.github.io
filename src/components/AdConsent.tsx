"use client";

import React, { useId, useSyncExternalStore } from "react";
import { CheckboxField } from "@buenhyden/design-system";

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

/** This tab, another tab, and a back/forward restore that may have missed either. */
const CONSENT_SIGNALS = [CONSENT_EVENT, "storage", "pageshow"];

function subscribe(onChange: () => void) {
  for (const type of CONSENT_SIGNALS) window.addEventListener(type, onChange);
  return () => {
    for (const type of CONSENT_SIGNALS) {
      window.removeEventListener(type, onChange);
    }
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
  for (const type of CONSENT_SIGNALS) {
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
  const id = useId();
  const granted = useAdConsent();
  if (!ADSENSE_CLIENT_ID) return null;

  return (
    <div
      role="group"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-hint`}
      className="rounded-xl border border-rim bg-canvas-subtle/50 p-4 sm:p-5"
    >
      <h3
        id={`${id}-title`}
        className="break-keep text-sm font-semibold text-ink"
      >
        {title}
      </h3>
      {/* Not the field's own hint: that one is inside the label, so a click on it consents. */}
      <p
        id={`${id}-hint`}
        className="mt-1.5 break-keep text-xs leading-relaxed text-ink-secondary"
      >
        {hint}
      </p>
      <CheckboxField
        className="mt-3"
        checked={granted}
        onChange={saveConsent}
        label={label}
      />
    </div>
  );
}
