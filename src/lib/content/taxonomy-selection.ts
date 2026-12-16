export type TaxonomySelectableItem = {
  slug: string;
  name: string;
  count: number;
};

export function notifyRepresentativeSelect<T extends TaxonomySelectableItem>(
  item: T,
  onRepresentativeSelect?: (item: T) => void,
) {
  onRepresentativeSelect?.(item);
}
