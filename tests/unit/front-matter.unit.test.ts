import { afterEach, describe, expect, it } from "vitest";
import { parseFrontMatter } from "@/lib/front-matter";

const ran = globalThis as { frontMatterRan?: boolean };

describe("parseFrontMatter", () => {
  afterEach(() => delete ran.frontMatterRan);

  it.each(["---js", "--- javascript", "\uFEFF---js"])(
    "refuses %j without running it",
    (opening) => {
      const code = `{ title: (globalThis.frontMatterRan = true, "x") }`;
      expect(() => parseFrontMatter(`${opening}\n${code}\n---\nbody`)).toThrow(
        'plain "---"',
      );
      expect(ran.frontMatterRan).toBeUndefined();
    },
  );

  it("reads plain YAML and text without front matter", () => {
    expect(parseFrontMatter("---\ndraft: false\n---\nbody")).toMatchObject({
      data: { draft: false },
      content: "body",
    });
    expect(parseFrontMatter("body").data).toEqual({});
  });
});
