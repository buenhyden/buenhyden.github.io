import React from "react";
import { serializeSafeJsonLd } from "@/lib/safe-json-ld";

export function JsonLdScript({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeSafeJsonLd(data) }}
    />
  );
}
