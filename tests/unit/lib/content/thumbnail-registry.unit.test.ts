import { describe, expect, it } from "vitest";
import {
  assertThumbnailRegistry,
  validateThumbnailRegistry,
  getCurrentThumbnailRegistryRecord,
  type CurrentMediaRegistration,
} from "@/lib/content/thumbnail-registry";
import type { ThumbnailCandidates } from "@/lib/content/resolve-thumbnail";
const identity = {
  sourceIdentity: "entries/private-source/index.md",
  locale: "en" as const,
  form: "essay" as const,
  role: "personal",
  primaryArea: null,
  domain: "life",
  surface: "home" as const,
};
const input: ThumbnailCandidates = { ...identity, authored: null };
const approved: CurrentMediaRegistration = {
  src: "/images/current/fixture.webp",
  width: 120,
  height: 80,
  alt: "Notebook sketch",
  semanticRole: "informative",
  registration: {
    status: "approved",
    identity,
    sourceSha256: "a".repeat(64),
    rightsRef: "fixture:rights",
    semanticRef: "fixture:semantics",
  },
};
describe("sparse current media registry", () => {
  it("uses an explicitly scoped Search Area before form, with shared bilingual bytes", () => {
    const common = (kind: string, key: string, src: string) => ({
      ...approved, src, alt: "", semanticRole: "decorative",
      registration: {
        status: "approved", scope: { surface: "search", kind, key, locales: ["en", "ko"] },
        sourceSha256: "b".repeat(64), rightsRef: "human:AI-created-site-use",
        semanticRef: "review:adjacent-visible-classification",
      },
    });
    const area = common("area", "security", "/images/common/area-security.webp");
    const form = common("form", "essay", "/images/common/form-essay.webp");
    const records = { area, form };
    expect(() => validateThumbnailRegistry({ area, overlap: { ...area,
      src: "/images/common/overlap.webp", registration: { ...area.registration,
        scope: { ...area.registration.scope, locales: ["ko"] },
      },
    } })).toThrow("Duplicate");
    for (const locale of ["ko", "en"] as const) {
      const search = { ...input, surface: "search" as const, primaryArea: "security", locale };
      expect(getCurrentThumbnailRegistryRecord(search, records)).toEqual(area);
      expect(getCurrentThumbnailRegistryRecord({ ...search, primaryArea: null }, records)).toEqual(form);
      expect(getCurrentThumbnailRegistryRecord({ ...search, surface: "detail" }, records)).toBeNull();
    }
    expect(() => validateThumbnailRegistry({ area: { ...area, registration: {
      ...area.registration, scope: { ...area.registration.scope, key: "unknown-area" },
    } } })).toThrow();
    expect(() => validateThumbnailRegistry({ area: { ...area, registration: {
      ...area.registration, scope: { ...area.registration.scope, locales: [] },
    } } })).toThrow();
  });
  it("accepts an empty approved registry without a required count or global art", () => {
    expect(validateThumbnailRegistry({})).toEqual({});
    expect(getCurrentThumbnailRegistryRecord(input)).toBeNull();
  });
  it("accepts one approved non-square record and matches its exact private semantic identity", () => {
    expect(getCurrentThumbnailRegistryRecord(input, { fixture: approved })).toEqual(approved);
    expect(() => assertThumbnailRegistry({ fixture: approved })).not.toThrow();
  });
  it.each([null, [], "registry"])("rejects invalid registry shape %j", (value) => {
    expect(() => validateThumbnailRegistry(value)).toThrow("object");
  });
  it.each([
    { sourceIdentity: "entries/other/index.md" },
    { locale: "ko" as const },
    { form: "note" as const },
    { role: "reflection" },
    { primaryArea: "security" },
    { domain: "culture" },
    { surface: "detail" as const },
  ])("does not reinterpret a mismatched identity %j as fallback permission", (change) => {
    expect(getCurrentThumbnailRegistryRecord({ ...input, ...change }, { fixture: approved })).toBeNull();
  });
  it.each(["HOLD", "rejected"] as const)("never publishes a %s registration", (status) => {
    expect(getCurrentThumbnailRegistryRecord(input, {
      fixture: { ...approved, registration: { ...approved.registration, status } },
    })).toBeNull();
  });
  it.each(["rightsRef", "semanticRef", "sourceSha256"])("fails an approved record missing %s", (field) => {
    expect(() => getCurrentThumbnailRegistryRecord(input, {
      fixture: { ...approved, registration: { ...approved.registration, [field]: "" } },
    })).toThrow("inspection");
  });
  it("rejects unsafe paths, invalid ratios, duplicate identities and retired tier fields", () => {
    for (const change of [
      { src: "/images/../private.webp" },
      { width: 0 },
      { height: Number.NaN },
      { tier: "representative" },
    ]) {
      expect(() => validateThumbnailRegistry({ fixture: { ...approved, ...change } })).toThrow();
    }
    expect(() => validateThumbnailRegistry({ a: approved, b: { ...approved, src: "/images/current/other.webp" } })).toThrow("Duplicate");
  });
});
