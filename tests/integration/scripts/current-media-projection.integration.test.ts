import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterEach, describe, expect, it, vi } from "vitest";
import { currentMediaFixture } from "../../node/assets/fixtures/thumbnail-catalogue.mjs";
import { runGenerator } from "../../../scripts/build/generate-thumbnail-registry.mjs";
import { syncPublicAssets } from "../../../scripts/build/sync-public-assets.mjs";
import { optimizePublicImages } from "../../../scripts/build/optimize-images.mjs";
import { checkDelivery } from "../../../scripts/validate/export/validate-thumbnail-delivery.mjs";
import { scanImageBudget } from "../../../scripts/validate/images/validate-image-budget.mjs";
import { buildPostThumbnailCandidates } from "@/lib/content/thumbnail-candidates";
import { resolveThumbnail } from "@/lib/content/resolve-thumbnail";
import * as registryReader from "@/lib/content/thumbnail-registry";
import { readerFixture } from "../../fixtures/recognition-media";
import { createOutsideVaultFixtureDirectory } from "../../support/workspace-purpose-content-fixture.mjs";
const cleanups: Array<() => void> = [];
const originals = path.resolve("images");
const sha = (bytes: Buffer) =>
  crypto.createHash("sha256").update(bytes).digest("hex");
const files = (root: string): string[] =>
  fs
    .readdirSync(root, { withFileTypes: true })
    .flatMap((entry) =>
      entry.isDirectory()
        ? files(path.join(root, entry.name))
        : [path.join(root, entry.name)],
    );
const sourceHashes = () =>
  Object.fromEntries(
    files(originals)
      .filter((file) => /\.(?:png|ico)$/u.test(file))
      .map((file) => [
        path.relative(originals, file),
        sha(fs.readFileSync(file)),
      ]),
  );
async function fixture() {
  const tempRoot = fs.realpathSync(os.tmpdir());
  const donorRelative = path.relative(path.resolve("."), tempRoot);
  // The shared factory guards this checkout; the source donor is protected too.
  if (
    donorRelative === "" ||
    (donorRelative !== ".." &&
      !donorRelative.startsWith(`..${path.sep}`) &&
      !path.isAbsolute(donorRelative))
  )
    throw new Error(
      "Media fixture temporary parent must be outside the source donor",
    );
  const { root, cleanup } = createOutsideVaultFixtureDirectory(
    "current-media-chain-",
  );
  cleanups.push(cleanup);
  const siteRoot = path.join(root, "site");
  const imagesRoot = path.join(siteRoot, "images");
  const webRoot = siteRoot;
  const publicRoot = path.join(webRoot, "public");
  const contentRoot = path.join(root, "content");
  fs.cpSync(originals, imagesRoot, { recursive: true });
  fs.mkdirSync(contentRoot);
  const entry = await currentMediaFixture(imagesRoot);
  const manifestPath = path.join(
    webRoot,
    "src/generated/thumbnail-registry.json",
  );
  const taxonomyPath = path.join(
    webRoot,
    "src/generated/thumbnail-taxonomy.json",
  );
  const options = { manifestPath, taxonomyPath, imagesRoot, entries: [entry] };
  await runGenerator({ ...options, mode: "emit" });
  await runGenerator({ ...options, mode: "check" });
  await syncPublicAssets({
    imagesRoot,
    contentRoot,
    publicRoot,
    staticRoot: path.join(root, "root-files"),
    routeMap: {},
    profile: "production",
    registrations: [entry],
  });
  return {
    root,
    siteRoot,
    webRoot,
    imagesRoot,
    publicRoot,
    contentRoot,
    entry,
    manifestPath,
    cacheRoot: path.join(root, "private-cache"),
  };
}
function cleanupFixtures() {
  for (const cleanup of cleanups.splice(0)) cleanup();
}

afterEach(() => {
  vi.restoreAllMocks();
  cleanupFixtures();
});

describe("media fixture filesystem ownership", () => {
  it.each(["dev", "ino"] as const)(
    "refuses cleanup when a different regular directory replaces the owned %s",
    async (changed) => {
      const root = path.join(
        path.resolve(os.tmpdir()),
        "current-media-chain-owned",
      );
      let replaced = false;
      const stop = new Error("Stop before copying original images");
      vi.spyOn(fs, "realpathSync").mockImplementation((value) =>
        path.resolve(String(value)),
      );
      vi.spyOn(fs, "mkdtempSync").mockReturnValue(root);
      vi.spyOn(fs, "lstatSync").mockImplementation((_value, options) => {
        expect(options?.bigint).toBe(true);
        return {
          dev: BigInt(replaced && changed === "dev" ? 18 : 17),
          ino: BigInt(
            replaced && changed === "ino"
              ? "9007199254740993"
              : "9007199254740992",
          ),
          isDirectory: () => true,
          isSymbolicLink: () => false,
        } as fs.BigIntStats;
      });
      const remove = vi.spyOn(fs, "rmSync").mockImplementation(() => undefined);
      vi.spyOn(fs, "cpSync").mockImplementation(() => {
        throw stop;
      });
      await expect(fixture()).rejects.toBe(stop);
      replaced = true;
      expect(cleanupFixtures).toThrow(/identity|device/u);
      expect(remove).not.toHaveBeenCalled();
    },
  );

  it.each([path.resolve("."), path.resolve("tests")])(
    "rejects protected temporary parent %s before allocation or copying",
    async (parent) => {
      vi.spyOn(os, "tmpdir").mockReturnValue(parent);
      vi.spyOn(fs, "realpathSync").mockImplementation((value) =>
        path.resolve(String(value)),
      );
      const allocate = vi.spyOn(fs, "mkdtempSync").mockImplementation(() => {
        throw new Error("Unsafe allocation reached");
      });
      const copy = vi.spyOn(fs, "cpSync").mockImplementation(() => {
        throw new Error("Unsafe source copy reached");
      });
      await expect(fixture()).rejects.toThrow(/outside/u);
      expect(allocate).not.toHaveBeenCalled();
      expect(copy).not.toHaveBeenCalled();
    },
  );
});

describe("approved media producer-to-delivery chain", () => {
  it("carries one synthetic 120x80 approval through generator, copy, WebP, delivery and clone-stable public DTO", async () => {
    const before = sourceHashes();
    expect(Object.keys(before)).toHaveLength(37);
    const f = await fixture();
    await optimizePublicImages({
      publicRoot: f.publicRoot,
      cacheRoot: f.cacheRoot,
    });
    expect((await checkDelivery(f.webRoot)).failures).toEqual([]);
    expect((await scanImageBudget(f.siteRoot)).summary).toMatchObject({
      thumbnails: 1,
      fail: 0,
    });
    const delivered = path.join(f.publicRoot, f.entry.src.slice(1));
    expect(await sharp(delivered).metadata()).toMatchObject({
      format: "webp",
      width: 120,
      height: 80,
    });
    const records = JSON.parse(fs.readFileSync(f.manifestPath, "utf8"));
    const actualLookup = registryReader.getCurrentThumbnailRegistryRecord;
    vi.spyOn(
      registryReader,
      "getCurrentThumbnailRegistryRecord",
    ).mockImplementation((input) => actualLookup(input, records));
    const post = readerFixture("blog");
    post.lang = "en";
    post.logicalSourceIdentity = f.entry.identity.sourceIdentity;
    post.sourcePath = path.join(f.contentRoot, post.logicalSourceIdentity);
    post.meta = {
      ...post.meta,
      type: "content/blog",
      content_kind: "essay",
      content_subkind: "personal",
      domain: "life",
    };
    const dto = resolveThumbnail(
      await buildPostThumbnailCandidates(post, { surface: "home" }),
    );
    expect(dto).toEqual({
      src: f.entry.src,
      width: 120,
      height: 80,
      alt: f.entry.alt,
      semanticRole: "informative",
      origin: "registered",
    });
    const otherClone = {
      ...post,
      sourcePath:
        "/other/profile/content/entries/private-source-canary/index.md",
    };
    expect(
      resolveThumbnail(
        await buildPostThumbnailCandidates(otherClone, { surface: "home" }),
      ),
    ).toEqual(dto);
    expect(Object.keys(dto!).sort()).toEqual([
      "alt",
      "height",
      "origin",
      "semanticRole",
      "src",
      "width",
    ]);
    expect(JSON.stringify(dto)).not.toMatch(
      /sourceIdentity|sourceSha256|rightsRef|semanticRef|registration|private-source-canary/,
    );
    for (const file of files(f.publicRoot)) {
      expect(file).not.toContain("thumbnails");
      expect(path.basename(file)).not.toBe("README.md");
      expect(
        fs.readFileSync(file).includes(Buffer.from("private-rights-canary")),
      ).toBe(false);
    }
    expect(sourceHashes()).toEqual(before);
  });
  it("does not turn a required transformation failure into optional absence or replacement art", async () => {
    const f = await fixture();
    fs.writeFileSync(
      path.join(f.publicRoot, "images/current/fixture.png"),
      "synthetic corrupt copied image",
    );
    await expect(
      optimizePublicImages({
        publicRoot: f.publicRoot,
        cacheRoot: f.cacheRoot,
      }),
    ).rejects.toThrow();
    expect((await checkDelivery(f.webRoot)).failures).toHaveLength(1);
    expect(fs.existsSync(path.join(f.publicRoot, f.entry.src.slice(1)))).toBe(
      false,
    );
    expect(sha(fs.readFileSync(path.join(f.imagesRoot, f.entry.source)))).toBe(
      f.entry.sourceSha256,
    );
  });
});
