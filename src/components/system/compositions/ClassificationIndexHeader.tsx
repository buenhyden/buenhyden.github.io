import { SectionEyebrow } from "@/components/system/primitives/SectionEyebrow";
import type { ReactNode } from "react";

export interface ClassificationIndexHeaderProps {
  titleId: string;
  kicker: ReactNode;
  title: ReactNode;
  description: ReactNode;
  count: ReactNode;
}

/**
 * Shared heading hierarchy for Categories, Tags, and Series landings.
 * The surrounding surface continues to own its data and result composition.
 */
export function ClassificationIndexHeader({
  titleId,
  kicker,
  title,
  description,
  count,
}: ClassificationIndexHeaderProps) {
  return (
    <header
      className="max-w-[65ch] border-b border-border/80 pb-8"
      data-system-composition="classification-index-header"
    >
      <SectionEyebrow>{kicker}</SectionEyebrow>
      <h1 className="type-page-title mt-2" id={titleId}>
        {title}
      </h1>
      <p className="type-page-deck mt-4 text-foreground/72">{description}</p>
      <p
        className="type-meta mt-5 text-foreground/65"
        data-classification-count
      >
        {count}
      </p>
    </header>
  );
}
