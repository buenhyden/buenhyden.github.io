// @vitest-environment node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RouteMap } from "../../../../src/lib/indexer";
import { buildCurrentSourceIndex } from "../../../../src/lib/content/current-source-index";
import type { CurrentLinkContext } from "../../../../src/lib/markdown/current-links";

let repoRoot: string;
let contentRoot: string;
let imagesRoot: string;
let sourceDir: string;
let output: string;
let mode: "local-first" | "global-first";

beforeEach(async () => {
  repoRoot = path.resolve(
    fs.mkdtempSync(path.join(os.tmpdir(), "paired-assets-")),
  );
  contentRoot = path.join(repoRoot, "content");
  imagesRoot = path.join(repoRoot, "site", "images");
  sourceDir = path.join(contentRoot, "entries", "probe");
  output = path.join(repoRoot, "public-media");
  mode = "local-first";
  fs.mkdirSync(sourceDir, { recursive: true });
  fs.mkdirSync(imagesRoot, { recursive: true });
  fs.writeFileSync(path.join(sourceDir, "index.md"), "![x](./x.png)\n");
  vi.resetModules();
  vi.doMock(
    "../../../../scripts/lib/workspace/repository-layout.mjs",
    async (importOriginal) => ({
      ...(await importOriginal<Record<string, unknown>>()),
      REPO_ROOT: repoRoot,
      CONTENT_ROOT: contentRoot,
      IMAGES_ROOT: imagesRoot,
    }),
  );
  vi.doMock("../../../../src/lib/config/site-config-loader.ts", () => ({
    loadSiteConfig: () => ({
      baseURL: "https://example.test",
      params: {
        imageOptimization: { enabled: false },
        assetResolution: {
          mode,
          globalRoots: ["images", "media"],
          allowSiblingAssets: true,
        },
      },
    }),
  }));
  vi.doMock("sharp", () => ({
    default: vi.fn(() => ({
      metadata: async () => ({ width: 2, height: 3 }),
    })),
  }));
  await consumers();
});

afterEach(() => {
  vi.doUnmock("../../../../scripts/lib/workspace/repository-layout.mjs");
  vi.doUnmock("../../../../src/lib/config/site-config-loader.ts");
  vi.doUnmock("sharp");
  vi.restoreAllMocks();
  fs.rmSync(repoRoot, { recursive: true, force: true });
});

function routeMap(bundleDir = "entries/probe", isIndex = false): RouteMap {
  return {
    "/posts/probe/": {
      kind: "page",
      routePath: "/posts/probe/",
      segments: ["posts", "probe"],
      bundleDir,
      lang: "ko",
      meta: { draft: false, title: "Probe" },
      isIndex,
      isBranch: false,
      sourcePath: "entries/probe/index.md",
    } as RouteMap[string],
  };
}

async function consumers() {
  // The .mjs selector caches its configuration outside Vitest's resetModules
  // registry. A query keeps the second mode independent in this same file.
  let selector;
  if (mode === "global-first") {
    selector =
      // @ts-expect-error Vitest accepts this cache-isolating module query.
      await import("../../../../scripts/build/content-asset-scope.mjs?global-first");
  } else {
    selector =
      await import("../../../../scripts/build/content-asset-scope.mjs");
  }
  const [{ markdownToHtml, prepareAuthoredHast }, { processContentImages }] =
    await Promise.all([
      import("../../../../src/lib/markdown"),
      import("../../../../scripts/build/process-content-images.mjs"),
    ]);
  const { selectedAssetSources } = selector;
  return {
    markdownToHtml,
    prepareAuthoredHast,
    selectedAssetSources,
    processContentImages,
  };
}

async function render(reference: string): Promise<string> {
  const { markdownToHtml } = await consumers();
  return markdownToHtml(`![x](${reference})\n`, "/posts/probe/", sourceDir);
}

it("refreshes image dimensions from changed bytes at the same path, including a repaired file", async () => {
  const file = path.join(sourceDir, "changing.png");
  const { default: sharp } = await import("sharp");
  vi.mocked(sharp).mockImplementation(
    (input) =>
      ({
        metadata: async () => {
          const bytes = Buffer.isBuffer(input)
            ? input
            : fs.readFileSync(String(input));
          const text = bytes.toString("utf8");
          if (text === "broken") throw new Error("Synthetic decoder rejection");
          const [width, height] = text.split("x").map(Number);
          return { width, height };
        },
      }) as ReturnType<typeof sharp>,
  );
  fs.writeFileSync(file, "2x3");
  const original = fs.statSync(file);
  expect(await render("./changing.png")).toContain('width="2" height="3"');
  fs.writeFileSync(file, "5x7");
  fs.utimesSync(file, original.atime, original.mtime);
  expect(await render("./changing.png")).toContain('width="5" height="7"');
  fs.writeFileSync(file, "broken");
  const broken = await render("./changing.png");
  expect(broken).not.toMatch(/width="\d+"/u);
  expect(broken).toContain("<img");
  fs.writeFileSync(file, "11x13");
  expect(await render("./changing.png")).toContain('width="11" height="13"');
});

it.each([
  "javascript:alert%281%29",
  "blob:https://example.test/image",
  "ftp://example.test/image.png",
  "file:///private/image.png",
  "data:image/svg+xml,%3Csvg%3E%3C/svg%3E",
  "javascript%253Aalert%25281%2529",
])(
  "rejects an unsupported image URI in the full rendering pipeline: %s",
  async (reference) => {
    await expect(render(reference)).rejects.toThrow(/image|media|asset/iu);
  },
);

it.each(["renderer", "selector"])(
  "preserves a valid percent-encoded PNG data image in the %s without treating binary bytes as a local path",
  async (consumer) => {
    const actualSharp = (await vi.importActual<typeof import("sharp")>("sharp"))
      .default;
    const bytes = await actualSharp({
      create: { width: 2, height: 3, channels: 3, background: "red" },
    })
      .png()
      .toBuffer();
    const reference =
      "data:image/png," +
      Array.from(
        bytes,
        (byte) => "%" + byte.toString(16).padStart(2, "0").toUpperCase(),
      ).join("");
    expect(reference).toContain("%89%50%4E%47");
    setBody(reference);
    const { selectedAssetSources } = await consumers();
    if (consumer === "selector") {
      expect(
        selectedAssetSources(routeMap(), "production", { contentRoot }).size,
      ).toBe(0);
    } else {
      const html = await render(reference);
      expect(html).toContain(`src="${reference}"`);
      expect(html).toContain("<img");
      expect(html).not.toContain('data-recovery-state="missing-media"');
    }
    const sharp = (await import("sharp")).default;
    expect(sharp).not.toHaveBeenCalled();
  },
);

function linkContext(): CurrentLinkContext {
  const source = routeMap()["/posts/probe/"];
  return {
    source,
    index: buildCurrentSourceIndex([source]),
    canonicalRoutePath: source.routePath,
    siteOrigins: new Set(["https://example.test"]),
    targets: new Map([[source.routePath, new Set<string>()]]),
  };
}

it.each([false, true])(
  "delivers an inspected PDF with link context=%s while leaving unreferenced neighbors private",
  async (withContext) => {
    const body = "[Read paper](./paper.pdf)\n";
    fs.writeFileSync(path.join(sourceDir, "index.md"), body);
    fs.writeFileSync(path.join(sourceDir, "paper.pdf"), "PDF fixture");
    fs.writeFileSync(path.join(sourceDir, "private.png"), "private canary");
    const { markdownToHtml, selectedAssetSources, processContentImages } =
      await consumers();
    const html = await markdownToHtml(
      body,
      "/posts/probe/",
      sourceDir,
      "ko",
      undefined,
      withContext ? { context: linkContext() } : undefined,
    );
    expect(html).toContain('href="/media/entries/probe/paper.pdf"');
    expect(html).not.toContain("resolvedAsset");
    expect([
      ...selectedAssetSources(routeMap(), "production", { contentRoot }),
    ]).toEqual([path.join(sourceDir, "paper.pdf")]);
    processContentImages({
      routeMap: routeMap(),
      profile: "production",
      contentRoot,
      publicMediaDir: output,
      log: () => undefined,
    });
    expect(
      fs.readFileSync(path.join(output, "entries/probe/paper.pdf"), "utf8"),
    ).toBe("PDF fixture");
    expect(fs.existsSync(path.join(output, "entries/probe/private.png"))).toBe(
      false,
    );
  },
);

it.each(["./missing.pdf", "/media/entries/probe/paper.pdf"])(
  "does not grant an uninspected attachment %s a public link",
  async (target) => {
    const { markdownToHtml } = await consumers();
    const body = `[Read paper](${target})`;
    await expect(
      markdownToHtml(body, "/posts/probe/", sourceDir),
    ).rejects.toThrow("Current link context required");
    const html = await markdownToHtml(
      body,
      "/posts/probe/",
      sourceDir,
      "ko",
      undefined,
      { context: linkContext() },
    );
    expect(html).not.toContain("href=");
    expect(html).toContain("사용할 수 없는 링크");
  },
);

it.each([
  { target: "./draft.md", name: "draft.md" },
  { target: "./draft%2emd", name: "draft.md" },
  { target: "./draft%2EMD", name: "draft.MD" },
  { target: "./draft.%6d%64?download=1#body", name: "draft.md" },
  { target: "./%64raft%2e%6d%64", name: "draft.md" },
])(
  "keeps an ordinary draft $target out of copied assets and attested links",
  async ({ target, name }) => {
    const body = `[Draft](${target})\n`;
    const inertDraft =
      "---\ntitle: Synthetic draft\ndraft: true\n---\nINERT_DRAFT_BODY_CANARY\n";
    fs.writeFileSync(path.join(sourceDir, "index.md"), body);
    fs.writeFileSync(path.join(sourceDir, name), inertDraft);
    const source = routeMap()["/posts/probe/"];
    const draft = {
      ...source,
      sourcePath: `entries/probe/${name}`,
      routePath: "/posts/draft/",
      meta: { ...source.meta, title: "Draft", draft: true },
    };
    const inventory = { ...routeMap(), [draft.routePath]: draft };
    const context = {
      ...linkContext(),
      index: buildCurrentSourceIndex([source, draft]),
    };
    const {
      markdownToHtml,
      prepareAuthoredHast,
      selectedAssetSources,
      processContentImages,
    } = await consumers();
    expect([
      ...selectedAssetSources(inventory, "production", { contentRoot }),
    ]).toEqual([]);
    processContentImages({
      routeMap: inventory,
      profile: "production",
      contentRoot,
      publicMediaDir: output,
      log: () => undefined,
    });
    expect(fs.existsSync(path.join(output, "entries/probe", name))).toBe(false);
    const prepared = await prepareAuthoredHast(body, {
      sourceDir,
      basePath: "/posts/probe/",
      lang: "ko",
    });
    expect(JSON.stringify(prepared)).not.toContain("resolvedAssetHref");
    expect(JSON.stringify(prepared)).not.toContain("/media/");
    for (const lang of ["ko", "en"]) {
      const html = await markdownToHtml(
        body,
        "/posts/probe/",
        sourceDir,
        lang,
        undefined,
        { context },
      );
      expect(html).not.toContain("href=");
      expect(html).toContain(
        lang === "en" ? "unavailable" : "사용할 수 없는 링크",
      );
      expect(html).not.toContain("INERT_DRAFT_BODY_CANARY");
    }
    await expect(
      markdownToHtml(body, "/posts/probe/", sourceDir),
    ).rejects.toThrow("Current link context required");
    expect(fs.readFileSync(path.join(sourceDir, name), "utf8")).toBe(
      inertDraft,
    );
  },
);

it.each([
  {
    name: "paper.PDF",
    target: "./paper%2ePDF?download=1#page=2",
    suffix: "?download=1#page=2",
  },
  {
    name: "archive.zip",
    target: "./archive.zip?download=1#archive",
    suffix: "?download=1#archive",
  },
  { name: "figure.png", target: "./figure%2epng#figure", suffix: "#figure" },
  {
    name: "query.pdf",
    target: "./query.pdf?reply=mailto%3Areader%40example.test#page:2",
    suffix: "?reply=mailto%3Areader%40example.test#page:2",
  },
])(
  "keeps checked ordinary attachment $name available with its query and fragment",
  async ({ name, target, suffix }) => {
    const body = `[Download](${target})\n`;
    fs.writeFileSync(path.join(sourceDir, "index.md"), body);
    fs.writeFileSync(path.join(sourceDir, name), "Synthetic attachment bytes");
    const { markdownToHtml, selectedAssetSources, processContentImages } =
      await consumers();
    expect([
      ...selectedAssetSources(routeMap(), "production", { contentRoot }),
    ]).toEqual([path.join(sourceDir, name)]);
    processContentImages({
      routeMap: routeMap(),
      profile: "production",
      contentRoot,
      publicMediaDir: output,
      log: () => undefined,
    });
    expect(
      fs.readFileSync(path.join(output, "entries/probe", name), "utf8"),
    ).toBe("Synthetic attachment bytes");
    const html = await markdownToHtml(
      body,
      "/posts/probe/",
      sourceDir,
      "ko",
      undefined,
      { context: linkContext() },
    );
    expect(html).toContain(`href="/media/entries/probe/${name}${suffix}"`);
  },
);

it.each([
  { target: "./draft.md::$DATA", name: "draft.md" },
  { target: "./draft.md%3A%3A%24DATA", name: "draft.md" },
  { target: "./draft.MD%3a%3a%24data", name: "draft.MD" },
])(
  "rejects a default-stream alias $target before selection, copying or rendering",
  async ({ target, name }) => {
    const body = `[Draft](${target})\n`;
    const canary = "ASSET182_INERT_DEFAULT_STREAM_CANARY";
    const draftBody = `---\ntitle: Inert draft\ndraft: true\n---\n${canary}\n`;
    const original = path.join(sourceDir, name);
    const aliasName = decodeURIComponent(target.slice(2));
    const alias = path.join(sourceDir, aliasName);
    fs.writeFileSync(path.join(sourceDir, "index.md"), body);
    fs.writeFileSync(original, draftBody);
    // POSIX can represent the same inode as a literal colon filename too.
    if (process.platform !== "win32") fs.linkSync(original, alias);
    const originalStat = fs.lstatSync(original, { bigint: true });
    const aliasStat = fs.lstatSync(alias, { bigint: true });
    expect([aliasStat.dev, aliasStat.ino, aliasStat.size]).toEqual([
      originalStat.dev,
      originalStat.ino,
      originalStat.size,
    ]);
    const { markdownToHtml, selectedAssetSources, processContentImages } =
      await consumers();
    let selectionError: unknown;
    let copyError: unknown;
    let renderError: unknown;
    let html = "";
    try {
      selectedAssetSources(routeMap(), "production", { contentRoot });
    } catch (error) {
      selectionError = error;
    }
    try {
      processContentImages({
        routeMap: routeMap(),
        profile: "production",
        contentRoot,
        publicMediaDir: output,
        log: () => undefined,
      });
    } catch (error) {
      copyError = error;
    }
    try {
      html = await markdownToHtml(
        body,
        "/posts/probe/",
        sourceDir,
        "ko",
        undefined,
        { context: linkContext() },
      );
    } catch (error) {
      renderError = error;
    }
    const copied = path.join(output, "entries/probe", name);
    expect({
      selectionBlocked: selectionError instanceof TypeError,
      copyBlocked: copyError instanceof TypeError,
      renderBlocked: renderError instanceof TypeError,
      regularDraftCreated: fs.existsSync(
        path.join(output, "entries/probe", name),
      ),
      aliasCreated: fs.existsSync(
        path.join(output, "entries/probe", aliasName),
      ),
      regularDraftContainsCanary:
        fs.existsSync(copied) &&
        fs.readFileSync(copied, "utf8").includes(canary),
      publicDownloadPublished: html.includes('href="/media/'),
    }).toEqual({
      selectionBlocked: true,
      copyBlocked: true,
      renderBlocked: true,
      regularDraftCreated: false,
      aliasCreated: false,
      regularDraftContainsCanary: false,
      publicDownloadPublished: false,
    });
    expect(fs.readFileSync(original, "utf8")).toBe(draftBody);
  },
);

function setBody(reference: string): void {
  fs.writeFileSync(path.join(sourceDir, "index.md"), `![x](${reference})\n`);
}

it("rejects an inline local stream before image inspection", async () => {
  const reference = "./draft.md::$DATA";
  setBody(reference);
  const original = path.join(sourceDir, "draft.md");
  fs.writeFileSync(original, "ASSET182_INERT_INLINE_CANARY");
  if (process.platform !== "win32")
    fs.linkSync(original, path.join(sourceDir, "draft.md::$DATA"));
  const sharp = (await import("sharp")).default;
  await expect(render(reference)).rejects.toThrow(
    "Unsupported authored image source",
  );
  expect(sharp).not.toHaveBeenCalled();
});

describe("renderer, selector and copier share source boundaries", () => {
  it.each([
    { fileName: "part#one.png", target: "./part%23one.png" },
    { fileName: "part%20one.png", target: "./part%2520one.png" },
  ])(
    "renders the exact local $fileName as a usable URL and copies its bytes",
    async ({ fileName, target }) => {
      const asset = path.join(sourceDir, fileName);
      fs.writeFileSync(asset, `local ${fileName}`);
      const body = `![special](${target})\n`;
      fs.writeFileSync(path.join(sourceDir, "index.md"), body);
      const { markdownToHtml, selectedAssetSources, processContentImages } =
        await consumers();

      const html = await markdownToHtml(body, "/posts/probe/", sourceDir);
      const src = html.match(/<img\b[^>]*\bsrc="([^"]+)"/i)?.[1] ?? "";
      expect(src).not.toBe("");
      const request = new URL(src, "https://example.test");
      expect(request.hash).toBe("");
      expect(request.search).toBe("");
      expect(decodeURIComponent(request.pathname)).toBe(
        `/media/entries/probe/${fileName}`,
      );
      expect([
        ...selectedAssetSources(routeMap(), "production", { contentRoot }),
      ]).toEqual([asset]);
      processContentImages({
        routeMap: routeMap(),
        profile: "production",
        contentRoot,
        publicMediaDir: output,
        log: () => undefined,
      });
      expect(
        fs.readFileSync(
          path.join(output, "entries", "probe", fileName),
          "utf8",
        ),
      ).toBe(`local ${fileName}`);
    },
  );

  it.each([
    { fileName: "part#one.png", target: "./part%23one.png" },
    { fileName: "part%20one.png", target: "./part%2520one.png" },
  ])(
    "renders the exact global $fileName as a usable URL without content ownership",
    async ({ fileName, target }) => {
      fs.writeFileSync(path.join(imagesRoot, fileName), `global ${fileName}`);
      const body = `![special](${target})\n`;
      fs.writeFileSync(path.join(sourceDir, "index.md"), body);
      const { markdownToHtml, selectedAssetSources } = await consumers();

      const html = await markdownToHtml(body, "/posts/probe/", sourceDir);
      const src = html.match(/<img\b[^>]*\bsrc="([^"]+)"/i)?.[1] ?? "";
      expect(src).not.toBe("");
      const request = new URL(src, "https://example.test");
      expect(request.hash).toBe("");
      expect(request.search).toBe("");
      expect(decodeURIComponent(request.pathname)).toBe(`/images/${fileName}`);
      expect(
        selectedAssetSources(routeMap(), "production", { contentRoot }).size,
      ).toBe(0);
    },
  );

  it("renders, selects and copies a reference image with an encoded space", async () => {
    const asset = path.join(sourceDir, "space name.png");
    fs.writeFileSync(asset, "space image");
    const body = "![picture][photo]\n\n[photo]: <./space name.png>\n";
    fs.writeFileSync(path.join(sourceDir, "index.md"), body);
    const { markdownToHtml, selectedAssetSources, processContentImages } =
      await consumers();

    const html = await markdownToHtml(body, "/posts/probe/", sourceDir);
    expect(html).toMatch(
      /src="\/media\/entries\/probe\/space(?: |%20)name\.png"/,
    );
    expect(html).not.toContain('data-recovery-state="missing-media"');
    expect([
      ...selectedAssetSources(routeMap(), "production", { contentRoot }),
    ]).toEqual([asset]);
    processContentImages({
      routeMap: routeMap(),
      profile: "production",
      contentRoot,
      publicMediaDir: output,
      log: () => undefined,
    });
    expect(
      fs.readFileSync(
        path.join(output, "entries", "probe", "space name.png"),
        "utf8",
      ),
    ).toBe("space image");
  });

  it("does not render or copy an encoded path outside contentRoot", async () => {
    const outside = path.join(repoRoot, "outside.png");
    fs.writeFileSync(outside, "outside marker");
    const body = "![escape](./%2e%2e/%2e%2e/%2e%2e/outside.png)\n";
    fs.writeFileSync(path.join(sourceDir, "index.md"), body);
    const { markdownToHtml, selectedAssetSources, processContentImages } =
      await consumers();

    expect(await markdownToHtml(body, "/posts/probe/", sourceDir)).toContain(
      'data-recovery-state="missing-media"',
    );
    expect(() =>
      selectedAssetSources(routeMap(), "production", { contentRoot }),
    ).toThrow(/does not resolve/);
    expect(() =>
      processContentImages({
        routeMap: routeMap(),
        profile: "production",
        contentRoot,
        publicMediaDir: output,
        log: () => undefined,
      }),
    ).toThrow(/does not resolve/);
    expect(fs.existsSync(output)).toBe(false);
    expect(fs.readFileSync(outside, "utf8")).toBe("outside marker");
  });

  it.each([
    {
      name: "reference image",
      body: "![reference][photo]\n\n[photo]: ./x.png\n",
    },
    { name: "Obsidian image", body: "![[x.png|portrait]]\n" },
  ])("selects and copies a rendered $name", async ({ body }) => {
    const asset = path.join(sourceDir, "x.png");
    fs.writeFileSync(asset, "selected image");
    fs.writeFileSync(path.join(sourceDir, "index.md"), body);
    const { markdownToHtml, selectedAssetSources, processContentImages } =
      await consumers();

    expect(await markdownToHtml(body, "/posts/probe/", sourceDir)).toContain(
      'src="/media/entries/probe/x.png"',
    );
    expect([
      ...selectedAssetSources(routeMap(), "production", { contentRoot }),
    ]).toEqual([asset]);
    processContentImages({
      routeMap: routeMap(),
      profile: "production",
      contentRoot,
      publicMediaDir: output,
      log: () => undefined,
    });
    expect(
      fs.readFileSync(path.join(output, "entries", "probe", "x.png"), "utf8"),
    ).toBe("selected image");
  });

  it("leaves code and math examples unselected when the renderer emits no image", async () => {
    fs.writeFileSync(path.join(sourceDir, "x.png"), "literal-only image");
    const body = [
      "```md",
      "![fenced](./x.png)",
      "![[x.png]]",
      "```",
      "    ![indented](./x.png)",
      "`![inline](./x.png)` and `![[x.png]]`",
      "$![math](./x.png)$",
      "",
      "$$",
      "![display](./x.png)",
      "$$",
      "",
    ].join("\n");
    fs.writeFileSync(path.join(sourceDir, "index.md"), body);
    const { markdownToHtml, selectedAssetSources, processContentImages } =
      await consumers();

    const html = await markdownToHtml(body, "/posts/probe/", sourceDir);
    expect(html).not.toMatch(/<img\b/i);
    expect(
      selectedAssetSources(routeMap(), "production", { contentRoot }).size,
    ).toBe(0);
    processContentImages({
      routeMap: routeMap(),
      profile: "production",
      contentRoot,
      publicMediaDir: output,
      log: () => undefined,
    });
    expect(fs.existsSync(path.join(output, "entries", "probe", "x.png"))).toBe(
      false,
    );
  });

  it("uses the same lexical source, media URL and copy destination", async () => {
    const asset = path.join(sourceDir, "x.png");
    fs.writeFileSync(asset, "local image");
    const { selectedAssetSources, processContentImages } = await consumers();
    expect(await render("./x.png")).toContain(
      'src="/media/entries/probe/x.png"',
    );
    expect([
      ...selectedAssetSources(routeMap(), "production", { contentRoot }),
    ]).toEqual([asset]);
    processContentImages({
      routeMap: routeMap(),
      profile: "production",
      contentRoot,
      publicMediaDir: output,
      log: () => undefined,
    });
    expect(
      fs.readFileSync(path.join(output, "entries", "probe", "x.png"), "utf8"),
    ).toBe("local image");
  }, 30_000);

  it("accepts a ..safe child while rejecting a sibling-prefix escape", async () => {
    const dotted = path.join(sourceDir, "..safe", "x.png");
    fs.mkdirSync(path.dirname(dotted));
    fs.writeFileSync(dotted, "safe child");
    setBody("./..safe/x.png");
    const { selectedAssetSources } = await consumers();
    expect(await render("./..safe/x.png")).toContain(
      'src="/media/entries/probe/safe/x.png"',
    );
    expect(
      selectedAssetSources(routeMap(), "production", { contentRoot }).has(
        dotted,
      ),
    ).toBe(true);

    const sibling = path.join(repoRoot, "content-shadow", "x.png");
    fs.mkdirSync(path.dirname(sibling));
    fs.writeFileSync(sibling, "outside marker");
    const escaped = "../../../content-shadow/x.png";
    setBody(escaped);
    const sharp = (await import("sharp")).default;
    vi.mocked(sharp).mockClear();
    expect(await render(escaped)).toContain(
      'data-recovery-state="missing-media"',
    );
    expect(sharp).not.toHaveBeenCalled();
    expect(() =>
      selectedAssetSources(routeMap(), "production", { contentRoot }),
    ).toThrow(/does not resolve/);
    const copy = vi.spyOn(fs, "copyFileSync");
    const { processContentImages } = await consumers();
    expect(() =>
      processContentImages({
        routeMap: routeMap(),
        profile: "production",
        contentRoot,
        publicMediaDir: output,
        log: () => undefined,
      }),
    ).toThrow(/does not resolve/);
    expect(copy).not.toHaveBeenCalled();
  });

  it("keeps retired catalogue addresses unresolved instead of translating held source art", async () => {
    const flat = path.join(imagesRoot, "thumbnails/global/default.png");
    fs.mkdirSync(path.dirname(flat), { recursive: true });
    fs.writeFileSync(flat, "held source art");
    const canonical = "thumbnails/catalogue/global/default.png";
    setBody(canonical);
    const { selectedAssetSources } = await consumers();
    expect(await render(canonical)).toContain(
      'data-recovery-state="missing-media"',
    );
    expect(() =>
      selectedAssetSources(routeMap(), "production", { contentRoot }),
    ).toThrow(/does not resolve/);
  });

  it.each([
    { reference: "thumbnails/global/default.png", invalidUri: false },
    { reference: String.raw`thumbnails\global\default.png`, invalidUri: true },
    {
      reference: String.raw`thumbnails\\global\\default.png`,
      invalidUri: true,
    },
  ])(
    "rejects raw source alias $reference in both consumers",
    async ({ reference, invalidUri }) => {
      const flat = path.join(imagesRoot, "thumbnails", "global", "default.png");
      fs.mkdirSync(path.dirname(flat), { recursive: true });
      fs.writeFileSync(flat, "global image");
      setBody(reference);
      const { selectedAssetSources } = await consumers();
      if (invalidUri)
        await expect(render(reference)).rejects.toThrow(
          "Unsupported authored image source",
        );
      else
        expect(await render(reference)).toContain(
          'data-recovery-state="missing-media"',
        );
      expect(() =>
        selectedAssetSources(routeMap(), "production", { contentRoot }),
      ).toThrow(/does not resolve|Unsupported authored image source/u);
    },
  );

  it.each([
    "/images/thumbnails/catalogue/global/default.png",
    "https://example.com/asset.png",
    "data:image/png;base64,AAAA",
  ])("keeps %s outside local source selection", async (reference) => {
    setBody(reference);
    const { selectedAssetSources } = await consumers();
    expect(await render(reference)).toContain("<img");
    expect(
      selectedAssetSources(routeMap(), "production", { contentRoot }).size,
    ).toBe(0);
  });

  it("rejects drive-shaped Markdown input before native source selection", async () => {
    const reference = String.raw`Z:\outside\asset.png`;
    setBody(reference);
    const { selectedAssetSources, processContentImages } = await consumers();
    const sharp = (await import("sharp")).default;
    await expect(render(reference)).rejects.toThrow(
      "Unsupported authored image source",
    );
    expect(() =>
      selectedAssetSources(routeMap(), "production", { contentRoot }),
    ).toThrow("Unsupported authored image source");
    expect(() =>
      processContentImages({
        routeMap: routeMap(),
        profile: "production",
        contentRoot,
        publicMediaDir: output,
        log: () => undefined,
      }),
    ).toThrow("Unsupported authored image source");
    expect(fs.existsSync(output)).toBe(false);
    expect(sharp).not.toHaveBeenCalled();
  });

  it.each(["local-first", "global-first"] as const)(
    "does not fall back after an unsafe winning %s source",
    async (selectedMode) => {
      mode = selectedMode;
      vi.resetModules();
      const local = path.join(sourceDir, "x.png");
      const global = path.join(imagesRoot, "x.png");
      const unsafe = selectedMode === "local-first" ? local : global;
      const safe = selectedMode === "local-first" ? global : local;
      fs.writeFileSync(safe, "safe fallback");
      fs.symlinkSync(path.join(repoRoot, "missing.png"), unsafe);
      const { selectedAssetSources, processContentImages } = await consumers();
      const sharp = (await import("sharp")).default;
      await expect(render("x.png")).rejects.toMatchObject({
        code: "ERR_UNSAFE_ASSET_REFERENCE",
      });
      expect(sharp).not.toHaveBeenCalled();
      expect(() =>
        selectedAssetSources(routeMap(), "production", { contentRoot }),
      ).toThrowError(
        expect.objectContaining({ code: "ERR_UNSAFE_ASSET_REFERENCE" }),
      );
      const copy = vi.spyOn(fs, "copyFileSync");
      expect(() =>
        processContentImages({
          routeMap: routeMap(),
          profile: "production",
          contentRoot,
          publicMediaDir: output,
          log: () => undefined,
        }),
      ).toThrowError(
        expect.objectContaining({ code: "ERR_UNSAFE_ASSET_REFERENCE" }),
      );
      expect(copy).not.toHaveBeenCalled();
    },
  );

  it.each(["EACCES", "EIO"])(
    "propagates %s inspection errors from both consumers before probing",
    async (code) => {
      const asset = path.join(sourceDir, "x.png");
      fs.writeFileSync(asset, "private marker");
      const { selectedAssetSources } = await consumers();
      const original = fs.lstatSync;
      vi.spyOn(fs, "lstatSync").mockImplementation((candidate, options) => {
        if (candidate === asset)
          throw Object.assign(new Error("private marker"), { code });
        return original(candidate, options);
      });
      const sharp = (await import("sharp")).default;
      await expect(render("./x.png")).rejects.toMatchObject({
        code: "ERR_UNSAFE_ASSET_REFERENCE",
      });
      expect(sharp).not.toHaveBeenCalled();
      expect(() =>
        selectedAssetSources(routeMap(), "production", { contentRoot }),
      ).toThrowError(
        expect.objectContaining({ code: "ERR_UNSAFE_ASSET_REFERENCE" }),
      );
    },
  );

  it.each(["local-first", "global-first"] as const)(
    "keeps %s precedence on the same fixture roots",
    async (selectedMode) => {
      mode = selectedMode;
      vi.resetModules();
      const local = path.join(sourceDir, "x.png");
      fs.writeFileSync(local, "local image");
      fs.writeFileSync(path.join(imagesRoot, "x.png"), "global image");
      const { selectedAssetSources } = await consumers();
      const html = await render("x.png");
      const selected = selectedAssetSources(routeMap(), "production", {
        contentRoot,
      });
      if (selectedMode === "local-first") {
        expect(html).toContain('src="/media/entries/probe/x.png"');
        expect([...selected]).toEqual([local]);
      } else {
        expect(html).toContain('src="/images/x.png"');
        expect(selected.size).toBe(0);
      }
    },
  );

  it("keeps normal missing-media fallback without probing or copying", async () => {
    setBody("./absent.png");
    const { selectedAssetSources, processContentImages } = await consumers();
    const sharp = (await import("sharp")).default;
    expect(await render("./absent.png")).toContain(
      'data-recovery-state="missing-media"',
    );
    expect(sharp).not.toHaveBeenCalled();
    expect(() =>
      selectedAssetSources(routeMap(), "production", { contentRoot }),
    ).toThrow(/does not resolve/);
    const copy = vi.spyOn(fs, "copyFileSync");
    expect(() =>
      processContentImages({
        routeMap: routeMap(),
        profile: "production",
        contentRoot,
        publicMediaDir: output,
        log: () => undefined,
      }),
    ).toThrow(/does not resolve/);
    expect(copy).not.toHaveBeenCalled();
  });

  it.each(["outside", "in-root", "dangling"])(
    "rejects a %s symlink before either consumer probes or copies",
    async (kind) => {
      const outside = path.join(repoRoot, "outside.png");
      const inside = path.join(contentRoot, "other.png");
      if (kind === "outside") fs.writeFileSync(outside, "outside marker");
      if (kind === "in-root") fs.writeFileSync(inside, "inside marker");
      const link = path.join(sourceDir, "x.png");
      fs.symlinkSync(
        kind === "outside"
          ? outside
          : kind === "in-root"
            ? inside
            : path.join(repoRoot, "absent.png"),
        link,
      );
      const { selectedAssetSources, processContentImages } = await consumers();
      const sharp = (await import("sharp")).default;
      await expect(render("./x.png")).rejects.toMatchObject({
        code: "ERR_UNSAFE_ASSET_REFERENCE",
      });
      expect(sharp).not.toHaveBeenCalled();
      expect(() =>
        selectedAssetSources(routeMap(), "production", { contentRoot }),
      ).toThrowError(
        expect.objectContaining({ code: "ERR_UNSAFE_ASSET_REFERENCE" }),
      );
      const copy = vi.spyOn(fs, "copyFileSync");
      expect(() =>
        processContentImages({
          routeMap: routeMap(),
          profile: "production",
          contentRoot,
          publicMediaDir: output,
          log: () => undefined,
        }),
      ).toThrowError(
        expect.objectContaining({ code: "ERR_UNSAFE_ASSET_REFERENCE" }),
      );
      expect(copy).not.toHaveBeenCalled();
    },
  );

  it.each(["../outside", "symlink"])(
    "rejects %s bundle directory before outside enumeration",
    async (kind) => {
      const outside = path.join(repoRoot, "outside");
      fs.mkdirSync(outside);
      fs.writeFileSync(path.join(outside, "private.png"), "outside marker");
      fs.writeFileSync(path.join(sourceDir, "x.png"), "local image");
      const bundleDir = kind === "symlink" ? "entries/linked" : "../outside";
      if (kind === "symlink") {
        fs.symlinkSync(
          outside,
          path.join(contentRoot, "entries", "linked"),
          "dir",
        );
      }
      const { selectedAssetSources } = await consumers();
      const readdir = vi.spyOn(fs, "readdirSync");
      const read = vi.spyOn(fs, "readFileSync");
      const copy = vi.spyOn(fs, "copyFileSync");
      expect([
        ...selectedAssetSources(routeMap(bundleDir, true), "production", {
          contentRoot,
        }),
      ]).toEqual([path.join(sourceDir, "x.png")]);
      const forbiddenDir =
        kind === "symlink"
          ? path.join(contentRoot, "entries", "linked")
          : outside;
      expect(
        readdir.mock.calls.some(
          ([dir]) => path.resolve(String(dir)) === forbiddenDir,
        ),
      ).toBe(false);
      expect(
        read.mock.calls.some(([file]) =>
          path.resolve(String(file)).startsWith(`${outside}${path.sep}`),
        ),
      ).toBe(false);
      expect(
        copy.mock.calls.some(([file]) =>
          path.resolve(String(file)).startsWith(`${outside}${path.sep}`),
        ),
      ).toBe(false);
    },
  );

  it.each(["", "."])(
    "keeps a root index bundleDir %j able to claim regular root assets",
    async (bundleDir) => {
      const asset = path.join(contentRoot, "root.png");
      fs.writeFileSync(asset, "root asset");
      fs.writeFileSync(
        path.join(contentRoot, "index.md"),
        "Root index\n![Root](./root.png)\n",
      );
      const map: RouteMap = {
        "/": {
          kind: "page",
          routePath: "/",
          segments: [],
          bundleDir,
          lang: "ko",
          meta: { draft: false, title: "Root", date: "2026-01-01" },
          isIndex: true,
          isBranch: false,
          sourcePath: "index.md",
          mediaBasePath: "/",
        } as RouteMap[string],
      };
      const { selectedAssetSources } = await consumers();
      expect([
        ...selectedAssetSources(map, "production", { contentRoot }),
      ]).toEqual([asset]);
    },
  );
});
