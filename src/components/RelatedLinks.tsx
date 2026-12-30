import React from "react";
import { ArrowUpRight } from "lucide-react";
import { AppLink as Link } from "@buenhyden/design-system";

/**
 * The boxed links to related work: one per line, or side by side with `wrap`.
 * Upstream replacement tracked in buenhyden/hy.design-system#227 (`RelatedLinkList`).
 */
export function RelatedLinks({
  items,
  wrap = false,
}: {
  items: readonly { slug: string; href: string; title: string }[];
  wrap?: boolean;
}) {
  return (
    <div className={`flex gap-1.5 ${wrap ? "flex-wrap" : "flex-col"}`}>
      {items.map((item) => (
        <Link
          key={item.slug}
          href={item.href}
          className="inline-flex min-h-9 max-w-full items-center justify-between gap-2 rounded-lg border border-rim bg-surface px-3 py-1.5 text-xs text-ink hover:border-category pointer-coarse:min-h-11"
        >
          <span className="truncate">{item.title}</span>
          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-category" />
        </Link>
      ))}
    </div>
  );
}
