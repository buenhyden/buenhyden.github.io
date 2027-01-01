import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { resolveDocumentLanguage } from "../../scripts/lib/docs/document-language.mjs";

const registry = JSON.parse(
  readFileSync("docs/99.templates/registry.json", "utf8"),
);
const templates = registry.profiles.filter(
  ({ template }: any) => template?.endsWith(".md") && existsSync(template),
);

describe("document language", () => {
  it.each([
    ["docs/03.specs/README.md", "ko"],
    ["docs/01.requirements/0006-a.md", "ko"],
    ["docs/03.specs/0001-a/spec.md", "ko"],
    ["docs/03.specs/0001-a/design.md", "ko"],
    ["docs/03.specs/0001-a/plan.md", "ko"],
    ["docs/03.specs/0001-a/01.tasks/tsk-0001-a.md", "en"],
    ["docs/00.workspace/01.project/0001-a.md", "ko"],
    ["docs/00.workspace/02.architecture/01.descriptions/0001-a.md", "ko"],
    ["docs/00.workspace/03.process/0001-a.md", "ko"],
    ["docs/00.workspace/06.maintenance/0001-a.md", "ko"],
    ["docs/05.operations/01.guides/0001-a.md", "ko"],
    ["docs/90.references/01.research/2026/m0001-a.md", "ko"],
    ["docs/03.specs/AGENTS.md", "en"],
    ["docs/AGENTS.md", "en"],
    ["docs\\00.workspace\\03.process\\0001-a.md", "ko"],
    ["docs\\03.specs\\0001-a\\01.tasks\\tsk-0001-a.md", "en"],
  ])("%s is %s", (sourcePath, language) => {
    expect(resolveDocumentLanguage({ sourcePath } as never)).toBe(language);
  });

  it("refuses a profile that declares the other language", () => {
    expect(() =>
      resolveDocumentLanguage({
        sourcePath: "docs/03.specs/0001-a/spec.md",
        profile: { language: { prose: "en" } },
      } as never),
    ).toThrow("contradicts ko");
  });

  it.each(
    templates as {
      id: string;
      template: string;
      language?: { prose: string };
    }[],
  )(
    "$id guides its author in its own language",
    ({ template, language: declared }) => {
      const language = declared?.prose ?? "en";
      const guidance = [
        ...readFileSync(template, "utf8").matchAll(/<!--\s*([\s\S]*?)-->/g),
      ].map(([, text]) => text);
      expect(guidance.length).toBeGreaterThan(0);
      for (const text of guidance)
        if (language === "ko") {
          expect(text).toMatch(/^작성 안내: /u);
          // Each sentence is Korean: code spans and registered names may stay.
          for (const sentence of text.replace(/`[^`]*`/g, "").split(/\.\s/u))
            if (/[A-Za-z]/u.test(sentence))
              expect(sentence).toMatch(/[가-힣]/u);
        } else {
          expect(text).toMatch(/^Author prompt: /u);
          expect(text).not.toMatch(/[가-힣]/u);
        }
    },
  );
});
