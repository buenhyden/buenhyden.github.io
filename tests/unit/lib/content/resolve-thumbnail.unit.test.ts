import { beforeEach, describe, expect, it, vi } from "vitest";
import { resolveThumbnail, type ThumbnailCandidates } from "@/lib/content/resolve-thumbnail";
import { getCurrentThumbnailRegistryRecord } from "@/lib/content/thumbnail-registry";

vi.mock("@/lib/content/thumbnail-registry", async (original) => ({
  ...(await original<object>()),
  getCurrentThumbnailRegistryRecord: vi.fn(() => null),
}));

const input: ThumbnailCandidates = {
  sourceIdentity: "/private/source/note.md", locale: "ko", form: "essay",
  role: "essay", primaryArea: null, domain: "blog", surface: "home", authored: null,
};
const authored = { src: "/images/editorial/cover.png", width: 1200, height: 800, alt: "Notebook sketch", semanticRole: "informative" as const };

describe("current media projection", () => {
  beforeEach(() => { vi.mocked(getCurrentThumbnailRegistryRecord).mockReset(); });

  it.each(["home", "list", "detail", "related", "og", "search"] as const)("leaves the optional %s slot text-only without approved media", (surface) => {
    expect(resolveThumbnail({ ...input, surface })).toBeNull();
  });

  it("prefers valid authored media and emits only the public projection", () => {
    const output = resolveThumbnail({ ...input, authored });
    expect(output).toEqual({ ...authored, origin: "authored" });
    expect(Object.keys(output!).sort()).toEqual(["alt", "height", "origin", "semanticRole", "src", "width"].sort());
    expect(JSON.stringify(output)).not.toContain("/private/");
    expect(Object.isFrozen(output)).toBe(true);
  });

  it("uses an explicitly registered current-semantic record", () => {
    vi.mocked(getCurrentThumbnailRegistryRecord).mockReturnValue({ ...authored });
    expect(resolveThumbnail(input)).toEqual({ ...authored, origin: "registered" });
  });

  it.each([
    { ...authored, width: 0 }, { ...authored, height: Number.NaN },
    { ...authored, src: "//host/cover.png" }, { ...authored, src: "/images/../private.png" },
    { ...authored, src: "/images/%2e%2e/private.png" }, { ...authored, alt: "" },
  ])("throws on invalid explicit media instead of falling through", (candidate) => {
    expect(() => resolveThumbnail({ ...input, authored: candidate })).toThrow();
  });

  it("preserves a declared decorative role with an empty alternative", () => {
    expect(resolveThumbnail({ ...input, authored: { ...authored, alt: "", semanticRole: "decorative" } })).toMatchObject({ alt: "", semanticRole: "decorative" });
  });

  it("propagates inspection failures", () => {
    vi.mocked(getCurrentThumbnailRegistryRecord).mockImplementation(() => { throw new Error("inspection failed"); });
    expect(() => resolveThumbnail(input)).toThrow("inspection failed");
  });
});
