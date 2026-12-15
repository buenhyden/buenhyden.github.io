"use client";

import { useEffect, useRef } from "react";

export function Copyright({ author }: { author?: string }) {
  const spanRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (spanRef.current) {
      spanRef.current.textContent = new Date().getFullYear().toString();
    }
  }, []);

  return (
    <p className="text-sm font-medium text-foreground/80">
      © <span ref={spanRef}>…</span> {author}
    </p>
  );
}
