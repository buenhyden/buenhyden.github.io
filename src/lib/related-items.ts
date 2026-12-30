import type { RelatedLinkItem } from "@buenhyden/design-system";

/** Backlinks in the form `RelatedLinkList` takes. */
export const relatedItems = (
  links: readonly { slug: string; href: string; title: string }[],
): RelatedLinkItem[] =>
  links.map(({ slug, href, title }) => ({ id: slug, label: title, href }));
