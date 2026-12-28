"use client";

import React, { useEffect, useRef, useState } from "react";
import { SearchFilterInput } from "@buenhyden/design-system";
import type { BlogDictionary } from "@/i18n/types";

const PAUSE_MS = 300;

/** What the address keeps of a text: `useUrlSyncedFacetState` drops "all", its word for no filter. */
const kept = (text: string) => (/^[aA]ll$/.test(text) ? "" : text);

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
  // A query that a reset, a link or Back changes wins over the text. One that this field wrote is the text already.
  if (value !== lastValue) {
    setLastValue(value);
    if (value !== kept(text)) setText(value);
  }

  // The filters or the query may change while the text waits, so the write looks at the newest ones.
  const latest = useRef({ value, onChange });
  useEffect(() => {
    latest.current = { value, onChange };
  }, [value, onChange]);

  // Only a key starts the wait. A new page or filter must not write the text again.
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <SearchFilterInput
      value={text}
      onChange={(next) => {
        setText(next);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => {
          if (latest.current.value === value && kept(next) !== value)
            latest.current.onChange(next);
        }, PAUSE_MS);
      }}
      placeholder={dict.archive.searchPlaceholder}
      ariaLabel={dict.archive.searchPlaceholder}
      clearLabel={dict.archive.clearSearchLabel}
    />
  );
}
