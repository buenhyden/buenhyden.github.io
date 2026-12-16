import {
  CONTENT_KIND_CATALOGUE,
  CONTENT_KIND_KEYS,
  buildPublicClassificationCatalogue,
} from "@/lib/content/classification-catalogue";
import dictionary from "../../../../config/content/content-classification-dictionary.json";
import rendering from "../../../../config/content/content-rendering-profile.json";
import { describe, expect, it } from "vitest";

describe("classification catalogue", () => {
  it("mirrors current registered editorial forms", () => {
    expect(CONTENT_KIND_KEYS).toEqual(Object.keys(dictionary.content_kinds));
    expect(
      Object.fromEntries(
        CONTENT_KIND_CATALOGUE.map(({ key, code }) => [key, code]),
      ),
    ).toEqual(
      Object.fromEntries(
        Object.entries(rendering.kind_defaults).map(([key, entry]) => [
          key,
          entry.code,
        ]),
      ),
    );
  });

  it("reads each form's code and labels from the rendering profile", () => {
    const defaults = rendering.kind_defaults as Record<
      string,
      { code: string; labels: { ko: string; en: string } }
    >;
    expect(CONTENT_KIND_CATALOGUE).toEqual(
      Object.keys(dictionary.content_kinds).map((key) => ({
        key,
        code: defaults[key].code,
        label: defaults[key].labels,
      })),
    );
  });

  it("accepts new registered Area, View and form with bilingual labels", () => {
    const registration = structuredClone(dictionary) as unknown as Record<
      string,
      any
    >;
    const profile = structuredClone(rendering) as unknown as Record<
      string,
      any
    >;
    registration.knowledge_areas.push({
      id: "new",
      slug: "new-area",
      labels: { ko: "새 영역", en: "New Area" },
    });
    registration.views.push({
      id: "new-view",
      labels: { ko: "새 보기", en: "New View" },
      members: ["new"],
    });
    registration.content_kinds.newform = { allowed_subkinds: ["new-subkind"] };
    profile.kind_defaults.newform = {
      code: "NEW",
      labels: { ko: "새 형식", en: "New Form" },
    };
    const catalogue = buildPublicClassificationCatalogue(
      registration as never,
      profile as never,
    );
    expect(catalogue.areas.at(-1)).toEqual({
      id: "new",
      slug: "new-area",
      label: { ko: "새 영역", en: "New Area" },
    });
    expect(catalogue.views.at(-1)?.members).toEqual(["new-area"]);
    expect(catalogue.forms.at(-1)?.key).toBe("newform");
  });

  it("rejects duplicate identities, labels and unknown View members", () => {
    const base = structuredClone(dictionary) as unknown as Record<string, any>;
    base.knowledge_areas.push({ ...base.knowledge_areas[0], id: "new" });
    expect(() => buildPublicClassificationCatalogue(base as never)).toThrow(
      /Duplicate Area slug/,
    );
    base.knowledge_areas.pop();
    base.knowledge_areas.push({
      id: "new",
      slug: "new-area",
      labels: { ko: "", en: "New Area" },
    });
    expect(() => buildPublicClassificationCatalogue(base as never)).toThrow(
      /labels/,
    );
    base.knowledge_areas.at(-1).labels.ko = base.knowledge_areas[0].labels.ko;
    expect(() => buildPublicClassificationCatalogue(base as never)).toThrow(
      /Duplicate Area ko label/,
    );
    base.knowledge_areas.pop();
    base.views.push({
      id: "new-view",
      labels: { ko: "새 보기", en: "New View" },
      members: ["missing"],
    });
    expect(() => buildPublicClassificationCatalogue(base as never)).toThrow(
      /members/,
    );
  });

  it("projects only bilingual label fields into every public identity", () => {
    const registration = structuredClone(dictionary) as unknown as Record<string, any>;
    const profile = structuredClone(rendering) as unknown as Record<string, any>;
    registration.knowledge_areas[0].labels.source_path = "PRIVATE_AREA_SOURCE";
    registration.views[0].labels.assignment_id = "PRIVATE_VIEW_ASSIGNMENT";
    const formKey = Object.keys(profile.kind_defaults)[0];
    profile.kind_defaults[formKey].labels.source_path = "PRIVATE_FORM_SOURCE";
    const catalogue = buildPublicClassificationCatalogue(
      registration as never,
      profile as never,
    );
    const serialized = JSON.stringify(catalogue);
    expect(serialized).not.toMatch(/PRIVATE_AREA_SOURCE|PRIVATE_VIEW_ASSIGNMENT|PRIVATE_FORM_SOURCE/);
    for (const item of [...catalogue.areas, ...catalogue.views, ...catalogue.forms]) {
      expect(Object.keys(item.label).sort()).toEqual(["en", "ko"]);
    }
    expect(Object.keys(CONTENT_KIND_CATALOGUE[0].label).sort()).toEqual(["en", "ko"]);
    expect(CONTENT_KIND_CATALOGUE[0].label).not.toBe(
      Object.values(rendering.kind_defaults)[0].labels,
    );
  });
});
