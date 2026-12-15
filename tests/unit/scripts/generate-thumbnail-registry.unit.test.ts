import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { afterEach, describe, expect, it } from "vitest";
import { currentMediaFixture } from "../../node/assets/fixtures/thumbnail-catalogue.mjs";
import sharp from "sharp";
import {
  generateThumbnailRegistry,
  generateThumbnailTaxonomy,
  parseRegistryArguments,
  runGenerator,
} from "../../../scripts/build/generate-thumbnail-registry.mjs";

const roots: string[] = [];
const tmp = () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "current-registry-"));
  roots.push(root);
  return root;
};
afterEach(() => {
  for (const root of roots.splice(0))
    fs.rmSync(root, { recursive: true, force: true });
});

describe("current approved media registry", () => {
  it("authenticates one common Search source and rejects global, stale and duplicate scopes", async () => {
    const imagesRoot = tmp();
    const entry = await currentMediaFixture(imagesRoot);
    const { identity: _identity, ...source } = entry;
    const common = {
      ...source,
      alt: "",
      semanticRole: "decorative",
      scope: {
        surface: "search",
        kind: "form",
        key: "essay",
        locales: ["en", "ko"],
      },
    };
    const records = Object.values(
      JSON.parse(
        await generateThumbnailRegistry({ imagesRoot, entries: [common] }),
      ),
    );
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({ registration: { scope: common.scope } });
    for (const scope of [
      { ...common.scope, surface: "home" },
      { ...common.scope, kind: "global" },
      { ...common.scope, key: "unregistered" },
      { ...common.scope, locales: ["en", "en"] },
    ])
      await expect(
        generateThumbnailRegistry({
          imagesRoot,
          entries: [{ ...common, scope }],
        }),
      ).rejects.toThrow();
    await expect(
      generateThumbnailRegistry({
        imagesRoot,
        entries: [common, { ...common, src: "/images/current/duplicate.webp" }],
      }),
    ).rejects.toThrow("Duplicate");
    await expect(
      generateThumbnailRegistry({
        imagesRoot,
        entries: [
          common,
          {
            ...common,
            src: "/images/current/overlap.webp",
            scope: { ...common.scope, locales: ["ko"] },
          },
        ],
      }),
    ).rejects.toThrow("Duplicate");
    expect(
      Object.keys(
        JSON.parse(
          await generateThumbnailRegistry({
            imagesRoot,
            entries: [
              { ...common, scope: { ...common.scope, locales: ["ko"] } },
              {
                ...common,
                src: "/images/current/english.webp",
                scope: { ...common.scope, locales: ["en"] },
              },
            ],
          }),
        ),
      ),
    ).toHaveLength(2);
    await expect(
      generateThumbnailRegistry({
        imagesRoot,
        entries: [{ ...common, sourceSha256: "0".repeat(64) }],
      }),
    ).rejects.toThrow("SHA256");
  });
  it("emits no registered art when the current approval input is empty", async () => {
    expect(
      JSON.parse(await generateThumbnailRegistry({ entries: [] })),
    ).toEqual({});
  });
  it.each(["--emit", "--check"])("accepts the explicit %s mode", (mode) => {
    expect(parseRegistryArguments([mode])).toEqual({ mode: mode.slice(2) });
  });
  it.each(
    [
      [],
      ["--chek"],
      ["--emit", "x"],
      ["--check", "--check"],
      ["--emit", "--check"],
    ].map((args) => ({ args })),
  )("rejects invalid arguments $args before changing outputs", ({ args }) => {
    expect(() => parseRegistryArguments(args)).toThrow("Usage:");
  });
  it("keeps an invalid CLI from changing the tracked manifest", () => {
    const file = path.resolve("src/generated/thumbnail-registry.json");
    const before = fs.readFileSync(file);
    const result = spawnSync(
      process.execPath,
      [
        "scripts/build/generate-thumbnail-registry.mjs",
        "--emit",
        "--unexpected",
      ],
      { cwd: process.cwd(), encoding: "utf8" },
    );
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("Usage:");
    expect(fs.readFileSync(file)).toEqual(before);
  });
  it("reaches an empty emit/check fixed point while preserving taxonomy generation", async () => {
    const root = tmp();
    const options = {
      manifestPath: path.join(root, "registry.json"),
      taxonomyPath: path.join(root, "taxonomy.json"),
      entries: [],
    };
    await runGenerator({ ...options, mode: "emit" });
    await expect(runGenerator({ ...options, mode: "check" })).resolves.toBe(
      "{}\n",
    );
    expect(fs.readFileSync(options.taxonomyPath, "utf8")).toBe(
      generateThumbnailTaxonomy(),
    );
    fs.writeFileSync(options.taxonomyPath, "{}");
    await expect(runGenerator({ ...options, mode: "check" })).rejects.toThrow(
      "stale",
    );
  });
  it("rejects a caller registry that omits an approved registration", async () => {
    const root = tmp();
    const imagesRoot = tmp();
    const options = {
      manifestPath: path.join(root, "registry.json"),
      taxonomyPath: path.join(root, "taxonomy.json"),
      imagesRoot,
      entries: [await currentMediaFixture(imagesRoot)],
    };
    await runGenerator({ ...options, mode: "emit" });
    fs.writeFileSync(options.manifestPath, "{}\n");
    await expect(runGenerator({ ...options, mode: "check" })).rejects.toThrow(
      "stale",
    );
  });
  it("decodes one explicitly approved non-square source without a fixed size tier", async () => {
    const imagesRoot = tmp();
    const entry = await currentMediaFixture(imagesRoot);
    const registry = JSON.parse(
      await generateThumbnailRegistry({ imagesRoot, entries: [entry] }),
    );
    expect(Object.values(registry)).toEqual([
      expect.objectContaining({
        src: entry.src,
        width: 120,
        height: 80,
        alt: entry.alt,
        semanticRole: "informative",
      }),
    ]);
    expect(
      crypto
        .createHash("sha256")
        .update(fs.readFileSync(path.join(imagesRoot, entry.source)))
        .digest("hex"),
    ).toBe(entry.sourceSha256);
  });
  it.each(["sourceSha256", "rightsRef", "semanticRef", "source", "identity"])(
    "rejects a broken approved %s before emission",
    async (field) => {
      const imagesRoot = tmp();
      const entry = await currentMediaFixture(imagesRoot);
      const invalid = {
        ...entry,
        [field]:
          field === "identity"
            ? { ...entry.identity, role: "content/blog" }
            : "",
      };
      await expect(
        generateThumbnailRegistry({ imagesRoot, entries: [invalid] }),
      ).rejects.toThrow();
    },
  );
  it("rejects stale source bytes, duplicate identities and escaping source paths", async () => {
    const imagesRoot = tmp();
    const entry = await currentMediaFixture(imagesRoot);
    await expect(
      generateThumbnailRegistry({ imagesRoot, entries: [entry, entry] }),
    ).rejects.toThrow("Duplicate");
    await expect(
      generateThumbnailRegistry({
        imagesRoot,
        entries: [{ ...entry, source: "../escape.png" }],
      }),
    ).rejects.toThrow();
    fs.appendFileSync(path.join(imagesRoot, entry.source), "changed");
    await expect(
      generateThumbnailRegistry({ imagesRoot, entries: [entry] }),
    ).rejects.toThrow("SHA256");
  });
  it("does not register held candidates or silently recover a decoder failure", async () => {
    const imagesRoot = tmp();
    const entry = await currentMediaFixture(imagesRoot);
    expect(
      JSON.parse(
        await generateThumbnailRegistry({
          imagesRoot,
          entries: [{ ...entry, status: "HOLD" }],
        }),
      ),
    ).toEqual({});
    const bad = Buffer.from("not a raster");
    fs.writeFileSync(path.join(imagesRoot, entry.source), bad);
    await expect(
      generateThumbnailRegistry({
        imagesRoot,
        entries: [
          {
            ...entry,
            sourceSha256: crypto.createHash("sha256").update(bad).digest("hex"),
          },
        ],
      }),
    ).rejects.toThrow();
  });
  it("fails the existing raw public source budget at 192KB without reducing source fidelity", async () => {
    const imagesRoot = tmp();
    const entry = await currentMediaFixture(imagesRoot);
    const source = path.join(imagesRoot, entry.source);
    const before = fs.readFileSync(source);
    const bytes = Buffer.concat([
      before,
      Buffer.alloc(192 * 1024 - before.length),
    ]);
    fs.writeFileSync(source, bytes);
    await expect(
      generateThumbnailRegistry({
        imagesRoot,
        entries: [
          {
            ...entry,
            sourceSha256: crypto
              .createHash("sha256")
              .update(bytes)
              .digest("hex"),
          },
        ],
      }),
    ).rejects.toThrow("192KB");
    expect(fs.readFileSync(source)).toEqual(bytes);
  });
  it("rejects a disguised source format before publishing uninspected originals", async () => {
    const imagesRoot = tmp();
    const entry = await currentMediaFixture(imagesRoot);
    const bytes = await sharp({
      create: { width: 120, height: 80, channels: 3, background: "red" },
    })
      .jpeg()
      .toBuffer();
    fs.writeFileSync(path.join(imagesRoot, entry.source), bytes);
    await expect(
      generateThumbnailRegistry({
        imagesRoot,
        entries: [
          {
            ...entry,
            sourceSha256: crypto
              .createHash("sha256")
              .update(bytes)
              .digest("hex"),
          },
        ],
      }),
    ).rejects.toThrow("format");
  });
});
