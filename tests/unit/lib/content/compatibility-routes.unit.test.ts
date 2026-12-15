import { categoryDisplayName } from "@/lib/content/category-label";
import { getCategoryColorClass } from "@/lib/content/scoped-taxonomy";
import routeMap from "@/generated/route-map.json";
import { describe, expect, it } from "vitest";

describe("retired route inventory", () => {
  it.each([
    "/coding-test/",
    "/en/coding-test/",
    "/archives/",
    "/en/archives/",
    "/highlights/",
    "/en/highlights/",
  ])("emits no build route for %s", (path) => {
    expect(Object.keys(routeMap)).not.toContain(path);
  });

  it("keeps coding-test as a current category after its root route is retired", () => {
    expect(categoryDisplayName("coding-test", "ko")).toBe("코딩 테스트");
    expect(categoryDisplayName("coding-test", "en")).toBe("Coding Tests");
    expect(getCategoryColorClass("coding-test")).toBe(
      getCategoryColorClass("ai-ml"),
    );
  });
});
