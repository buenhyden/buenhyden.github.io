import { describe, expect, it } from "vitest";
import { categoryDisplayName } from "@/lib/content/category-label";
describe("category display name", () => {
  it("uses the dictionary label in the page language", () => {
    expect(categoryDisplayName("graphics-interactive-techniques", "en")).toBe(
      "Graphics and Interactive Techniques",
    );
    expect(categoryDisplayName("graphics-interactive-techniques", "ko")).toBe(
      "그래픽스·상호작용 기법",
    );
    expect(categoryDisplayName("ai-ml", "en")).toBe("AI & ML");
  });

  it("falls back to the stored value, never a title-cased slug", () => {
    expect(categoryDisplayName("not-registered", "en")).toBe("not-registered");
  });
});
