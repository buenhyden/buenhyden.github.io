import { describe, expect, it } from "vitest";
import { matchedDerivedAlternates } from "@/lib/metadata/derived-alternates";

const ko = {
  href: "/categories/x/",
  identities: ["a", "b"],
  pageIdentities: ["a"],
  valid: true,
};
const en = {
  href: "/en/categories/x/",
  identities: ["a", "b"],
  pageIdentities: ["a"],
  valid: true,
};
describe("derived route alternates", () => {
  it("links only matching existing identities in both directions", () => {
    const evidence = { ko, en };
    expect(matchedDerivedAlternates(ko.href, "ko", evidence)).toEqual({
      canonical: ko.href,
      languages: { ko: ko.href, en: en.href },
    });
    expect(matchedDerivedAlternates(en.href, "en", evidence)).toEqual({
      canonical: en.href,
      languages: { ko: ko.href, en: en.href },
    });
  });
  it.each([
    { ...en, valid: false },
    { ...en, identities: ["a", "other"] },
    { ...en, identities: ["b", "a"] },
    { ...en, pageIdentities: ["b"] },
    { ...en, identities: [] },
  ])("does not link missing or differing selected pages", (candidate) => {
    expect(
      matchedDerivedAlternates(ko.href, "ko", { ko, en: candidate }),
    ).toEqual({ canonical: ko.href });
  });
  it("never links if the current canonical is not the generated href", () => {
    expect(matchedDerivedAlternates("/wrong/", "ko", { ko, en })).toEqual({
      canonical: "/wrong/",
    });
  });
});
