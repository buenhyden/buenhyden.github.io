import { markdownToHtml } from "@/lib/markdown";
import { mediaCreditNode } from "@/lib/markdown/media-credit";
import { parseFragment } from "parse5";
import { describe, expect, it } from "vitest";

// Full unified pipeline: give the cold start room, same as the sibling suites.
const TIMEOUT = 30_000;
const AVATAR = "avatar/editorial-avatar.png";

type Node = {
  nodeName: string;
  childNodes?: Node[];
  value?: string;
  attrs?: { name: string; value: string }[];
};
function nodes(html: string): Node[] {
  const out: Node[] = [];
  const visit = (node: Node) => {
    out.push(node);
    node.childNodes?.forEach(visit);
  };
  visit(parseFragment(html) as Node);
  return out;
}
const attr = (node: Node | undefined, name: string) =>
  node?.attrs?.find((item) => item.name === name)?.value;
const text = (node: Node): string =>
  node.value ?? (node.childNodes ?? []).map(text).join("");

describe("R2 image alt text", () => {
  it(
    "renders the decorative marker as an empty alt",
    { timeout: TIMEOUT },
    async () => {
      const html = await markdownToHtml(`![decorative](${AVATAR})\n`);
      const img = nodes(html).find((node) => node.nodeName === "img");
      expect(attr(img, "src")).toBe(`/images/${AVATAR}`);
      expect(attr(img, "alt")).toBe("");
      expect(html).not.toContain("decorative");
    },
  );

  it(
    "never falls back to the file name for an embed without alt text",
    { timeout: TIMEOUT },
    async () => {
      const html = await markdownToHtml(`![[${AVATAR}]]\n`);
      const img = nodes(html).find((node) => node.nodeName === "img");
      expect(attr(img, "alt")).toBe("");
      expect(html).not.toContain('alt="avatar');
    },
  );

  it(
    "keeps a descriptive embed alt and blanks a decorative figure alt",
    { timeout: TIMEOUT },
    async () => {
      const embed = await markdownToHtml(`![[${AVATAR}|A desk sketch]]\n`);
      expect(
        attr(
          nodes(embed).find((n) => n.nodeName === "img"),
          "alt",
        ),
      ).toBe("A desk sketch");
      const figure = await markdownToHtml(
        `{{< figure src="${AVATAR}" alt="decorative" >}}\n`,
      );
      expect(figure).toContain('alt=""');
      expect(figure).not.toContain('alt="decorative"');
    },
  );
});

describe("R3 image credits", () => {
  it(
    "places the licensed attribution right after its image",
    { timeout: TIMEOUT },
    async () => {
      const html = await markdownToHtml(
        `![A desk sketch](./${AVATAR})\n`,
        "blog",
        undefined,
        "en",
        [
          {
            src: AVATAR,
            origin: "licensed",
            author: "Jane <b>Doe</b>",
            source_url: "https://example.com/photo",
            license: "CC-BY-4.0",
          },
        ],
      );
      const all = nodes(html);
      const credit = all.find((node) => attr(node, "data-media-credit") === "");
      expect(credit).toBeDefined();
      expect(text(credit!)).toBe("Image: Jane <b>Doe</b> · CC-BY-4.0");
      const link = (credit!.childNodes ?? []).find((n) => n.nodeName === "a");
      expect(attr(link, "href")).toBe("https://example.com/photo");
      expect(all.some((node) => node.nodeName === "b")).toBe(false);
      // The credit follows the image (or its picture wrapper) in document order.
      const imageIndex = all.findIndex((node) => node.nodeName === "img");
      expect(all.indexOf(credit!)).toBeGreaterThan(imageIndex);
    },
  );

  it(
    "renders no credit for an image without a media entry",
    { timeout: TIMEOUT },
    async () => {
      const html = await markdownToHtml(
        `![A desk sketch](${AVATAR})\n`,
        "blog",
        undefined,
        "en",
        [{ src: "other.png", origin: "licensed", author: "Someone" }],
      );
      expect(html).not.toContain("data-media-credit");
    },
  );
});

describe("media credit node", () => {
  it("labels AI-generated media in the page language", () => {
    const node = mediaCreditNode(
      "./a.png",
      [{ src: "a.png", origin: "ai-generated" }],
      "ko",
    );
    expect(node?.children).toEqual([
      { type: "text", value: "이미지: " },
      { type: "text", value: "AI 생성" },
    ]);
  });

  it("credits nothing for own media without author or license", () => {
    expect(mediaCreditNode("a.png", [{ src: "a.png", origin: "own" }])).toBe(
      null,
    );
    expect(mediaCreditNode("a.png", undefined)).toBe(null);
  });

  it("links only an http(s) source", () => {
    const node = mediaCreditNode("a.png", [
      {
        src: "a.png",
        origin: "licensed",
        author: "Jane",
        source_url: "javascript:alert(1)",
        license: "CC0-1.0",
      },
    ]);
    expect(node?.children).toEqual([
      { type: "text", value: "이미지: " },
      { type: "text", value: "Jane" },
      { type: "text", value: " · CC0-1.0" },
    ]);
  });
});
