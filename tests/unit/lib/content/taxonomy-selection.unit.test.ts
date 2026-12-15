import { describe, expect, it, vi } from "vitest";
import {
  notifyRepresentativeSelect,
  type TaxonomySelectableItem,
} from "../../../../src/lib/content/taxonomy-selection";

describe("taxonomy representative selection", () => {
  it("invokes the callback with the selected item when provided", () => {
    const onRepresentativeSelect = vi.fn();
    const item: TaxonomySelectableItem = {
      slug: "second-brain",
      name: "second-brain",
      count: 7,
    };

    notifyRepresentativeSelect(item, onRepresentativeSelect);

    expect(onRepresentativeSelect).toHaveBeenCalledWith(item);
  });

  it("is a no-op when no callback is provided", () => {
    expect(() =>
      notifyRepresentativeSelect({
        slug: "taxonomy",
        name: "taxonomy",
        count: 1,
      }),
    ).not.toThrow();
  });
});
