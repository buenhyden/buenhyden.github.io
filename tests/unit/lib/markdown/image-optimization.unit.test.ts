import { markdownToHtml } from "@/lib/markdown";
import { describe, expect, it } from "vitest";

// Full unified pipeline: give the cold start room, same as the code-window suite.
const TIMEOUT = 30_000;

describe("markdown article image optimization", () => {
  it(
    "replaces an unresolved local image with a semantic static fallback",
    { timeout: TIMEOUT },
    async () => {
      const html = await markdownToHtml(
        "![Architecture map](definitely-missing-hardening-image.png)\n",
        "posts",
        "/tmp/definitely-missing-hardening-content",
      );

      expect(html).not.toContain("<img");
      expect(html).toContain('data-recovery-state="missing-media"');
      expect(html).toContain('role="img"');
      expect(html).toContain("Architecture map");
    },
  );

  it(
    "resolves a global asset with lazy loading and intrinsic dimensions",
    { timeout: TIMEOUT },
    async () => {
      const html = await markdownToHtml(
        "![Avatar](avatar/editorial-avatar.png)\n",
      );

      expect(html).toContain('src="/images/avatar/editorial-avatar.png"');
      expect(html).toContain('loading="lazy"');
      expect(html).toContain('decoding="async"');
      // Intrinsic size probed from the file so the browser reserves the
      // aspect ratio (CLS guard); exact values belong to the asset, not
      // the test.
      expect(html).toMatch(/width="\d+"/);
      expect(html).toMatch(/height="\d+"/);
    },
  );

  it(
    "leaves remote images lazy but without probed dimensions",
    { timeout: TIMEOUT },
    async () => {
      const html = await markdownToHtml(
        "![Remote](https://example.com/pic.png)\n",
      );

      expect(html).toContain('loading="lazy"');
      expect(html).toContain('decoding="async"');
      expect(html).not.toMatch(/width="\d+"/);
    },
  );
});

it("does not resolve retired catalogue art through a hidden source alias", async () => {
  const html = await markdownToHtml(
    "![Default](thumbnails/catalogue/global/default.png)\n",
  );
  expect(html).not.toContain("<img");
  expect(html).toContain('data-recovery-state="missing-media"');
});

it("does not expose flat source aliases while resolving global Markdown assets", async () => {
  const html = await markdownToHtml(
    "![Default](thumbnails/global/default.png)\n",
  );
  expect(html).not.toContain("<img");
  expect(html).toContain('data-recovery-state="missing-media"');
});

it.each([
  "thumbnails/./global/default.png",
  "thumbnails//global/default.png",
  "thumbnails/../thumbnails/global/default.png",
])(
  "rejects normalized flat source alias %s in the Markdown pipeline",
  async (source) => {
    const html = await markdownToHtml(`![Thumbnail](${source})\n`);
    expect(html).not.toContain("<img");
    expect(html).toContain('data-recovery-state="missing-media"');
    expect(html).not.toContain("/images/thumbnails/global/default.png");
  },
);

it.each([
  String.raw`thumbnails\global\default.png`,
  String.raw`thumbnails\\global\\default.png`,
])(
  "rejects backslashes before resolving a source alias: %s",
  async (source) => {
    await expect(markdownToHtml(`![Thumbnail](${source})\n`)).rejects.toThrow(
      "Unsupported authored image source",
    );
  },
);

it.each([
  [
    "./avatar/editorial-avatar.png",
    "/images/avatar/editorial-avatar.png",
    1254,
    1254,
  ],
  [
    "editorial/./projects-editorial.png",
    "/images/editorial/projects-editorial.png",
    1536,
    1024,
  ],
  [
    "editorial//projects-editorial.png",
    "/images/editorial/projects-editorial.png",
    1536,
    1024,
  ],
])(
  "keeps the existing normalized global address for %s",
  async (source, address, width, height) => {
    const html = await markdownToHtml(`![Thumbnail](${source})\n`);
    expect(html).toContain(`src="${address}"`);
    expect(html).toContain(`width="${width}"`);
    expect(html).toContain(`height="${height}"`);
  },
);
