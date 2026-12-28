"use client";

import React, { useEffect, useState } from "react";
import { SearchFilterInput } from "@buenhyden/design-system";
import type { BlogDictionary } from "@/i18n/types";

const PAUSE_MS = 300;

/**
 * The search field of a list that keeps its query in the address. The field follows every key, and the address waits
 * for a pause: WebKit stops the page after 100 address changes in ten seconds, and every change counts twice with Next.
 */
export function UrlSearchInput({
  dict,
  value,
  onChange,
}: {
  dict: BlogDictionary;
  value: string;
  onChange: (value: string) => void;
}) {
  const [text, setText] = useState(value);
  const [lastValue, setLastValue] = useState(value);
  // A reset, a link or Back changes the address without the field, and wins over the text.
  if (value !== lastValue) {
    setLastValue(value);
    setText(value);
  }

  useEffect(() => {
    if (text === value) return;
    const timer = setTimeout(() => onChange(text), PAUSE_MS);
    return () => clearTimeout(timer);
  }, [text, value, onChange]);

  return (
    <SearchFilterInput
      value={text}
      onChange={setText}
      placeholder={dict.archive.searchPlaceholder}
      ariaLabel={dict.archive.searchPlaceholder}
      clearLabel={dict.archive.clearSearchLabel}
    />
  );
}
