// @vitest-environment node
import { describe, expect, it } from "vitest";

import {
  markdownImageTargets,
  markdownAssetTargets,
} from "../../../../src/lib/markdown/image-references";
import { bodyImages } from "../../../../scripts/lib/content/public-input-rules.mjs";

const imageOptions = { enabled: false };

describe("effective Markdown image targets", () => {
  it("shares the input validator's effective image set and rejects unsafe ordinary URIs", () => {
    const source = [
      "![Reference][image]",
      "{{< figure './figure.png' alt='A chart' >}}",
      "$![math](./ignored.png)$",
      '<img src="./literal.png" alt="Literal">',
      "",
      "[image]: <./reference image.png>",
    ].join("\n");
    expect(markdownImageTargets(source, imageOptions)).toEqual(
      bodyImages(source).map((image) => image.src),
    );
    expect(
      markdownAssetTargets(source, imageOptions)
        .filter((target) => target.kind === "image")
        .map((target) => target.target),
    ).toEqual(bodyImages(source).map((image) => image.src));
    for (const src of [
      "javascript:alert(1)",
      "file:///private/a.png",
      "%256aavascript%253Aalert",
      "data:image/svg+xml,svg",
    ]) {
      expect(() =>
        markdownImageTargets(`![Description](<${src}>)`, imageOptions),
      ).toThrow("Unsupported authored image source");
      expect(() =>
        markdownAssetTargets(`![Description](<${src}>)`, imageOptions),
      ).toThrow("Unsupported authored image source");
    }
  });

  it("retains explicit attachment targets without selecting link-looking code", () => {
    expect(
      markdownAssetTargets(
        "![Photo](./photo.png)\n[Paper](./paper.pdf)\n`[Private](./private.pdf)`\n[Article](/posts/intro/)\n",
        imageOptions,
      ),
    ).toEqual([
      { target: "./photo.png", kind: "image" },
      { target: "./paper.pdf", kind: "link" },
      { target: "/posts/intro/", kind: "link" },
    ]);
  });
  it("collects ordinary, reference and Obsidian image nodes in source order", () => {
    const markdown = [
      "![ordinary](./ordinary.png)",
      "![reference][photo]",
      "![[obsidian.png|Obsidian alternative]]",
      "",
      "[photo]: ./reference.png",
    ].join("\n");

    expect(markdownImageTargets(markdown, imageOptions)).toEqual([
      "./ordinary.png",
      "./reference.png",
      "./obsidian.png",
    ]);
  });

  it("keeps image-looking syntax in code and math out of the target list", () => {
    const markdown = [
      "```md",
      "![fence](./fence.png)",
      "![[fence-embed.png]]",
      "```",
      "    ![indented](./indent.png)",
      "`![inline](./inline.png)` and `![[inline-embed.png]]`",
      "$![math](./math.png)$",
      "",
      "$$",
      "![display](./display.png)",
      "$$",
    ].join("\n");

    expect(markdownImageTargets(markdown, imageOptions)).toEqual([]);
  });

  it("recognizes an image in a callout without selecting a wikilink", () => {
    const markdown = [
      "> [!note] Picture",
      "> ![actual][picture] and [[unrelated page]]",
      "",
      "[picture]: <./callout image.png>",
    ].join("\n");

    expect(markdownImageTargets(markdown, imageOptions)).toEqual([
      "./callout%20image.png",
    ]);
  });

  it("preserves literal alternatives without interpreting their markup as images", () => {
    expect(
      markdownImageTargets(
        '![[photo.png|<img src="injected.png">]]',
        imageOptions,
      ),
    ).toEqual(["./photo.png"]);
    expect(
      markdownImageTargets(
        "<span>![[private.png]]</span> and ![[public.png]]",
        imageOptions,
      ),
    ).toEqual(["./public.png"]);
    expect(
      markdownImageTargets("{{< youtube dQw4w9WgXcQ >}}", imageOptions),
    ).toEqual([]);
  });

  it("collects a typed figure with ordinary and reference images in source order", () => {
    const markdown = [
      "![ordinary](./ordinary.png)",
      '{{< figure src="./figure.png" alt="Chart" caption="Figure" >}}',
      "",
      "![reference][photo]",
      "",
      "[photo]: ./reference.png",
    ].join("\n");

    expect(markdownImageTargets(markdown, imageOptions)).toEqual([
      "./ordinary.png",
      "./figure.png",
      "./reference.png",
    ]);
  });

  it("does not select media syntax from code, math or authored HTML", () => {
    const markdown = [
      "```md",
      '{{< figure src="./fenced.png" >}}',
      "![[fenced-embed.png]]",
      "```",
      '    {{< figure src="./indented.png" >}}',
      '`{{< figure src="./inline.png" >}}`',
      "`![[inline-embed.png]]`",
      "$![[math-embed.png]]$",
      "",
      "$$",
      "![[display-embed.png]]",
      "$$",
      '<div>{{< figure src="./html.png" >}} ![[html-embed.png]]</div>',
    ].join("\n");

    expect(markdownImageTargets(markdown, imageOptions)).toEqual([]);
  });
});
