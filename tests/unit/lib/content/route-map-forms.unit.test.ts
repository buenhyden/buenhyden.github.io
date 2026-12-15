import { describe, expect, it } from "vitest";
import routeMap from "../../../../src/generated/route-map.json";
import { assertRouteMapForms } from "../../../../src/lib/content/routing";

const node = (content_kind: string, content_subkind: string) => ({
  "/x/": { sourcePath: "Blog/x.md", meta: { content_kind, content_subkind } },
});

describe("assertRouteMapForms", () => {
  it("rejects an unregistered form pair", () => {
    expect(() =>
      assertRouteMapForms(node("travel", "no-such-subkind") as never),
    ).toThrow(
      "Route map form is not registered: Blog/x.md travel/no-such-subkind",
    );
  });
  it("accepts a legacy pair the dictionary maps", () => {
    expect(() =>
      assertRouteMapForms(node("technical", "concept-explanation") as never),
    ).not.toThrow();
  });
  it("accepts the committed route map", () => {
    expect(() => assertRouteMapForms(routeMap as never)).not.toThrow();
  });
});

describe("route map review provenance", () => {
  it("keeps translation review provenance out of the runtime route map", () => {
    const serialized = JSON.stringify(routeMap);
    expect(serialized).not.toContain("translation_review");
    expect(serialized).not.toMatch(/"\/root\//u);
  });
});
