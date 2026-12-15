import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { deflateSync } from "node:zlib";

export const repositoryRoot = path.resolve(import.meta.dirname, "..", "..");
export const dictionaryPath =
  "config/content/content-classification-dictionary.json";
export const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
function platformCandidate(mode) {
  if (mode === undefined) return null;
  assert.equal(mode, "1", "TSK0008_PLATFORM_CANDIDATE must be 1 when supplied");
  const images = [
    [
      "scripts/build/run-content-profile.mjs",
      "2c17fb8a716b754360d6ea184c0fc3e0858f1794016b500a7b3e9996583f1e55",
    ],
    [
      "package.json",
      "8bbc4d6be5a20425abb8e62adf210f5d1a285deaa5800eed46a9d597e1c843a1",
    ],
    [
      "package-lock.json",
      "994a7000c5922295d8c039a9702f4c93cf5f733b374ba24ea0c7c83ef2df2e2b",
    ],
  ];
  const selected = new Map(
    images.map(([relative, expected]) => {
      const bytes = fs.readFileSync(
        path.join(
          repositoryRoot,
          ".workspace/qa-temp/tsk0008-platform-candidate",
          relative,
        ),
      );
      assert.equal(
        hash(bytes),
        expected,
        `platform candidate hash drift: ${relative}`,
      );
      return [relative, bytes.toString("utf8")];
    }),
  );
  const manifest = JSON.parse(selected.get("package.json"));
  const lock = JSON.parse(selected.get("package-lock.json"));
  const sourceLock = JSON.parse(
    fs.readFileSync(path.join(repositoryRoot, "package-lock.json"), "utf8"),
  );
  assert.equal(manifest.devDependencies["cross-spawn"], "7.0.6");
  assert.equal(lock.packages[""].devDependencies["cross-spawn"], "7.0.6");
  assert.equal(lock.packages["node_modules/cross-spawn"].version, "7.0.6");
  assert.deepEqual(
    lock.packages["node_modules/cross-spawn"],
    sourceLock.packages["node_modules/cross-spawn"],
  );
  return selected;
}
export function writeFixture(root, relative, bytes) {
  const target = path.join(root, relative);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, bytes);
}

// Authored test inputs, independent of both the live dictionary and mutations.
export function fixtureDictionary() {
  return {
    version: "1.0.0",
    category_vocabularies: {
      blog_til: ["culture", "learning"],
    },
    content_kinds: {
      travel: { allowed_subkinds: ["culture-observation"] },
      reference: { allowed_subkinds: ["topic-index", "concept-reference"] },
      tutorial: { allowed_subkinds: ["how-to"] },
    },
    source_recommended_subkinds: ["topic-index", "concept-reference"],
    knowledge_areas: [
      {
        id: "spd",
        labels: { en: "Platforms", ko: "플랫폼" },
        notation: "SPD",
        slug: "specialized-platform-development",
        source: "synthetic",
        added_on: "2026-01-01",
      },
      {
        id: "af",
        labels: { en: "Algorithms", ko: "알고리즘" },
        notation: "AF",
        slug: "algorithmic-foundations",
        source: "synthetic",
        added_on: "2026-01-01",
      },
    ],
    domains: [
      {
        id: "learning",
        number: 10,
        blog_til_label: "Learning",
        labels: { en: "Learning", ko: "학습" },
        source: "synthetic",
        added_on: "2026-01-01",
      },
    ],
    subject_areas: {
      learning: [
        {
          id: "tech-cs",
          number: 0,
          labels: { en: "Tech", ko: "기술" },
          default_category: "learning",
          source: "synthetic",
          added_on: "2026-01-01",
        },
      ],
    },
    document_assignments: [],
  };
}

function fixtureRegistry() {
  const blogLeaf = (locale) => ({
    id: locale ? "content:blog/leaf/locale-en" : "content:blog/leaf",
    layer: "content",
    enforcement: "semantic-enforced",
    match: {
      path_regexes: [
        locale
          ? "^content/entries/[a-z0-9-]+/index\\.en\\.md$"
          : "^content/entries/[a-z0-9-]+/index\\.md$",
      ],
      frontmatter_types: ["content/blog"],
    },
    frontmatter: {
      required: [
        "type",
        "title",
        "date",
        "draft",
        "content_kind",
        "content_subkind",
        "categories",
      ],
      optional: ["tags", ...(locale ? ["locale"] : []), "slug", "url"],
      forbidden: [],
      order: [
        "type",
        "title",
        "date",
        "draft",
        "content_kind",
        "content_subkind",
        "categories",
        "tags",
        ...(locale ? ["locale"] : []),
        "slug",
        "url",
      ],
      properties: {
        type: { type: "string", const: "content/blog" },
        draft: { type: "boolean" },
        ...(locale ? { locale: { type: "string", const: "en" } } : {}),
      },
    },
  });
  return { profiles: [blogLeaf(false), blogLeaf(true)] };
}

export function createOutsideVaultFixtureDirectory(prefix) {
  assert.ok(
    prefix.length > 0 &&
      path.basename(prefix) === prefix &&
      prefix !== "." &&
      prefix !== "..",
  );
  const parent = fs.realpathSync(os.tmpdir());
  const relative = path.relative(fs.realpathSync(repositoryRoot), parent);
  if (
    relative === "" ||
    (relative !== ".." &&
      !relative.startsWith(".." + path.sep) &&
      !path.isAbsolute(relative))
  ) {
    throw new Error("fixture temporary parent must be outside the Vault");
  }
  const root = fs.mkdtempSync(path.join(parent, prefix));
  const created = fs.lstatSync(root, { bigint: true });
  assert.ok(created.isDirectory() && !created.isSymbolicLink());
  const { dev: createdDev, ino: createdIno } = created;
  const cleanup = () => {
    const resolved = path.resolve(root);
    assert.equal(path.dirname(resolved), parent);
    assert.ok(path.basename(resolved).startsWith(prefix));
    const stat = fs.lstatSync(resolved, {
      throwIfNoEntry: false,
      bigint: true,
    });
    if (!stat) return;
    assert.ok(stat.isDirectory() && !stat.isSymbolicLink());
    assert.equal(fs.realpathSync(resolved), resolved);
    assert.equal(
      stat.dev,
      createdDev,
      "fixture root device changed before cleanup",
    );
    assert.equal(
      stat.ino,
      createdIno,
      "fixture root identity changed before cleanup",
    );
    // Parallel fixtures can briefly hold a Windows handle during cleanup.
    fs.rmSync(resolved, {
      recursive: true,
      force: true,
      maxRetries: 5,
      retryDelay: 200,
    });
  };
  return { root, cleanup };
}

export function createContentFixture({
  dictionary = fixtureDictionary(),
} = {}) {
  const { root, cleanup } =
    createOutsideVaultFixtureDirectory("task8-content-");
  try {
    const env = Object.fromEntries(
      Object.entries(process.env).filter(
        ([key]) =>
          !/^GIT_|^TSK0008_PLATFORM_CANDIDATE$|^CONTENT_(PREVIOUS_DICTIONARY_REVISION|EXPECTED_CLASSIFICATION_SHA256)$/iu.test(
            key,
          ),
      ),
    );
    const git = (...args) =>
      execFileSync("git", ["-C", root, "-c", "core.autocrlf=false", ...args], {
        env,
        encoding: "utf8",
        windowsHide: true,
      });
    // Commit only the independently authored predecessor before writing the candidate.
    writeFixture(
      root,
      dictionaryPath,
      '{"version":"0.1.0","document_assignments":[]}\n',
    );
    git("init", "--quiet");
    git("add", "--", dictionaryPath);
    git(
      "-c",
      "user.name=Synthetic QA",
      "-c",
      "user.email=qa@example.invalid",
      "-c",
      "commit.gpgsign=false",
      "commit",
      "--quiet",
      "-m",
      "fixture: independent predecessor",
    );
    const previousDictionaryRevision = git("rev-parse", "HEAD").trim();
    const candidateBytes = JSON.stringify(dictionary, null, 2) + "\n";
    const expectedClassificationSha256 = hash(candidateBytes);
    writeFixture(root, dictionaryPath, candidateBytes);
    fs.mkdirSync(path.join(root, "content"), { recursive: true });
    return {
      root,
      pins: { previousDictionaryRevision, expectedClassificationSha256 },
      env: {
        ...env,
        CONTENT_PREVIOUS_DICTIONARY_REVISION: previousDictionaryRevision,
        CONTENT_EXPECTED_CLASSIFICATION_SHA256: expectedClassificationSha256,
      },
      cleanup,
    };
  } catch (error) {
    try {
      cleanup();
    } catch (cleanupError) {
      if (error instanceof Error) error.cleanupError = cleanupError;
    }
    throw error;
  }
}

// Copy only ordinary executable import closure, never live Vault/content inputs.
export function copyOrdinaryModules(
  root,
  entries,
  { platformCandidateMode } = {},
) {
  const selected = platformCandidate(platformCandidateMode);
  const copied = new Set();
  const visit = (relative) => {
    const source = path.resolve(repositoryRoot, relative);
    relative = path.relative(repositoryRoot, source).replaceAll("\\", "/");
    assert.match(
      relative,
      /^(?:(?:scripts|src|tests)\/|config\/contracts\/[A-Za-z0-9._-]+\.json$|docs\/99\.templates\/01\.contracts\/[A-Za-z0-9._-]+\.json$|config\/content\/content-rendering-profile\.json$)/u,
    );
    assert.match(relative, /\.(?:mjs|cjs|js|ts|tsx|json)$/u);
    if (copied.has(relative)) return;
    copied.add(relative);
    // Importers need a registry module, but fixture execution must not copy the
    // live metadata registry. The caller can later install a tailored fixture.
    const text =
      relative === "config/contracts/document-profile-registry.json"
        ? `${JSON.stringify(fixtureRegistry())}\n`
        : (selected?.get(relative) ?? fs.readFileSync(source, "utf8"));
    writeFixture(root, relative, text);
    for (const match of text.matchAll(
      /(?:from\s*|import\s*\(|import\s*|require\s*\()(["'])(\.[^"']+)\1/gu,
    )) {
      const base = path.resolve(path.dirname(source), match[2]);
      const target = [
        base,
        base + ".ts",
        base + ".mjs",
        base + ".js",
        path.join(base, "index.ts"),
      ].find((file) => fs.existsSync(file) && fs.statSync(file).isFile());
      assert.ok(target, `unresolved ordinary import ${relative}: ${match[2]}`);
      visit(path.relative(repositoryRoot, target));
    }
  };
  entries.forEach(visit);
  writeFixture(
    root,
    "package.json",
    selected?.get("package.json") ?? '{"type":"module"}\n',
  );
  if (selected)
    writeFixture(root, "package-lock.json", selected.get("package-lock.json"));
  const dependencies = path.join(root, "node_modules");
  if (!fs.existsSync(dependencies))
    fs.symlinkSync(
      path.join(repositoryRoot, "node_modules"),
      dependencies,
      process.platform === "win32" ? "junction" : "dir",
    );
}

const legacyKinds = [
  "technical",
  "research",
  "instructional",
  "project",
  "event",
  "essay",
  "travel",
  "health",
  "review",
  "reference",
];

// blog-data ships this assignment in the disclosure; here it is authored.
const WEB_SEARCH_ASSIGNMENT = {
  primary_area: "spd",
  related_areas: ["af"],
  views: ["web-fixture"],
};

function webFixtureDictionary(withCanonicalSearchClassification = false) {
  const dictionary = fixtureDictionary();
  dictionary.legacy_kind_map = Object.fromEntries(
    legacyKinds.map((kind) => [
      `${kind}|fixture`,
      { kind: "tutorial", subkind: "how-to" },
    ]),
  );
  if (withCanonicalSearchClassification) {
    dictionary.category_vocabularies.blog_til.push(
      "specialized-platform-development",
    );
    dictionary.views = [
      {
        id: "web-fixture",
        labels: { en: "Fixture Web", ko: "합성 웹" },
        members: ["spd"],
        source: "synthetic web test fixture",
        added_on: "2026-01-01",
      },
    ];
  }
  return dictionary;
}

function pngChunk(type, data) {
  const name = Buffer.from(type, "ascii");
  const chunk = Buffer.alloc(12 + data.length);
  chunk.writeUInt32BE(data.length, 0);
  name.copy(chunk, 4);
  data.copy(chunk, 8);
  let crc = 0xffffffff;
  for (const byte of Buffer.concat([name, data])) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1)
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  chunk.writeUInt32BE((crc ^ 0xffffffff) >>> 0, 8 + data.length);
  return chunk;
}

function fixturePng(size, index) {
  const scanline = Buffer.alloc(size * 3 + 1);
  const red = (index * 37 + 17) % 256;
  const green = (index * 67 + 29) % 256;
  const blue = (index * 97 + 43) % 256;
  for (let pixel = 0; pixel < size; pixel += 1) {
    scanline[1 + pixel * 3] = red;
    scanline[2 + pixel * 3] = green;
    scanline[3 + pixel * 3] = blue;
  }
  const pixels = Buffer.alloc(size * scanline.length);
  for (let row = 0; row < size; row += 1)
    scanline.copy(pixels, row * scanline.length);
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  header[9] = 2;
  return Buffer.concat([
    Buffer.from("89504e470d0a1a0a", "hex"),
    pngChunk("IHDR", header),
    pngChunk("IDAT", deflateSync(pixels)),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

export function createWebContentFixture({
  platformCandidateMode,
  withCanonicalSearchClassification = false,
} = {}) {
  // Validate all fixed mirrors before createContentFixture makes its first write.
  platformCandidate(platformCandidateMode);
  // Real-generator suites opt into an independently authored canonical search
  // dataset. Primitive/source-root suites retain their earlier isolated inputs.
  const dictionary = webFixtureDictionary(withCanonicalSearchClassification);
  const fixture = createContentFixture({ dictionary });
  try {
    copyOrdinaryModules(
      fixture.root,
      [
        "scripts/build/run-content-profile.mjs",
        "scripts/build/generate-route-map.mjs",
        "scripts/build/sync-public-assets.mjs",
        "scripts/build/generate-search-index.mjs",
        "scripts/build/generate-thumbnail-registry.mjs",
        "scripts/build/optimize-images.mjs",
        "scripts/build/generate-taxonomy-index.mjs",
        "scripts/build/generate-seo.mjs",
        "scripts/validate/content/validate-content-contracts.mjs",
        "scripts/validate/content/validate-metadata.mjs",
        "scripts/validate/content/validate-structure.mjs",
      ],
      { platformCandidateMode },
    );
    // Only ordinary site configuration and authored test fixtures are copied;
    // the fixture keeps its own authored classification dictionary.
    fs.cpSync(
      path.join(repositoryRoot, "config"),
      path.join(fixture.root, "config"),
      {
        recursive: true,
        filter: (source) =>
          path.resolve(source) !== path.resolve(repositoryRoot, dictionaryPath),
      },
    );
    const params = path.join(fixture.root, "config/_default/params.toml");
    fs.writeFileSync(
      params,
      fs
        .readFileSync(params, "utf8")
        .replace(/^featuredPost = .*\r?\n/mu, "")
        .replace(
          "[home]",
          '[home]\nfeaturedPost = { default = "/posts/entries/a-public/", ko = "/posts/entries/a-public/", en = "/en/posts/entries/a-public/" }',
        ),
    );
    for (const relative of [
      "src",
      "images",
      "root-files",
      "tests",
      "scripts",
      "scripts/lib/git",
    ])
      fs.mkdirSync(path.join(fixture.root, relative), { recursive: true });
    const thumbnails = [
      ...Object.keys(dictionary.content_kinds).map((form) => [
        `form/${form}.png`,
        512,
      ]),
      ...dictionary.knowledge_areas.map(({ slug }) => [
        `area/${slug}.png`,
        512,
      ]),
      ...["posts", "blog", "til"].map((section) => [
        `section/${section}.png`,
        512,
      ]),
      ["global/default.png", 512],
    ];
    thumbnails.forEach(([name, size], index) =>
      writeFixture(
        fixture.root,
        `images/thumbnails/${name}`,
        fixturePng(size, index),
      ),
    );
    // Real generator tests own synthetic approvals and bytes; never inherit
    // the author's current art registrations through the module import closure.
    writeFixture(
      fixture.root,
      "scripts/build/current-media-registrations.json",
      JSON.stringify(
        Object.keys(dictionary.content_kinds).map((form) => ({
          status: "approved",
          source: `thumbnails/form/${form}.png`,
          src: `/images/common/form-${form}.webp`,
          sourceSha256: hash(
            fs.readFileSync(
              path.join(fixture.root, `images/thumbnails/form/${form}.png`),
            ),
          ),
          rightsRef: "synthetic-fixture-only:rights",
          semanticRef: "synthetic-fixture-only:decoration",
          alt: "",
          semanticRole: "decorative",
          scope: {
            surface: "search",
            kind: "form",
            key: form,
            locales: ["en", "ko"],
          },
        })),
        null,
        2,
      ) + "\n",
    );
    fs.cpSync(
      path.join(repositoryRoot, "tests/fixtures/content-profiles/content"),
      path.join(fixture.root, "tests/fixtures/content-profiles/content"),
      { recursive: true },
    );
    if (withCanonicalSearchClassification) {
      for (const relative of [
        "entries/a-public/index.md",
        "entries/b-draft/index.md",
        "entries/b-draft/index.en.md",
        "entries/c-second-draft/index.md",
      ]) {
        const target = path.join(
          fixture.root,
          "tests/fixtures/content-profiles/content",
          relative,
        );
        const source = fs
          .readFileSync(target, "utf8")
          .replace(
            /^(?:content_kind|content_subkind|categories|zk_source):[^\r\n]*(?:\r?\n|$)/gmu,
            "",
          );
        fs.writeFileSync(
          target,
          source.replace(
            /^---\r?\n/u,
            "---\ncontent_kind: tutorial\ncontent_subkind: how-to\ncategories: [specialized-platform-development]\n",
          ),
        );
      }
    }
    const posts = {
      "entries/a-public/index.md": `---
type: content/blog
title: "A Public Post"
date: "2026-01-05"
draft: false
content_kind: tutorial
content_subkind: how-to
categories: [learning]
tags: [shared]
slug: a-public
url: "/posts/fx-area/a-public/"
---

Public tutorial content for fixture A.
`,
      "entries/a-public/index.en.md": `---
type: content/blog
title: "A Public Post EN"
date: "2026-01-05"
draft: false
content_kind: tutorial
content_subkind: how-to
categories: [learning]
tags: [shared]
locale: en
slug: a-public
url: "/posts/fx-area/a-public/"
---

English public tutorial content for fixture A.
`,
      "entries/b-draft/index.md": `---
type: content/blog
title: "B Draft Post"
date: "2026-01-06"
draft: true
content_kind: tutorial
content_subkind: how-to
categories: [learning]
tags: [b-only]
slug: b-draft
url: "/posts/fx-area/b-draft/"
---

Draft content referencing an asset: ![m-only](./m-only.png)
`,
      "entries/s-sibling-draft/index.md": `---
type: content/blog
title: "S Sibling Draft"
date: "2026-01-09"
draft: true
content_kind: tutorial
content_subkind: how-to
categories: [learning]
url: "/blog/s-sibling-draft/"
---

This sibling draft contains SIBLING-SECRET in its body.
`,
    };
    for (const [relative, source] of Object.entries(posts)) {
      const classified =
        withCanonicalSearchClassification && source.includes('url: "/posts/')
          ? source.replace(
              "categories: [learning]",
              "categories: [specialized-platform-development]",
            )
          : source;
      writeFixture(fixture.root, `content/${relative}`, classified);
    }
    writeFixture(
      fixture.root,
      "content/entries/b-draft/m-only.png",
      fs.readFileSync(
        path.join(
          repositoryRoot,
          "tests/fixtures/content-profiles/content/entries/b-draft/m-only.png",
        ),
      ),
    );
    for (const relative of [
      ".prettierrc.json",
      ".prettierignore",
      "tests/support/workspace-purpose-content-fixture.mjs",
    ])
      writeFixture(
        fixture.root,
        relative,
        fs.readFileSync(path.join(repositoryRoot, relative)),
      );
    // Content classification reads the tag registry; the fixture tags need no entry.
    writeFixture(
      fixture.root,
      "config/content/tag-registry.json",
      `${JSON.stringify({ version: "1.0.0", promotion_threshold: 5, tags: [] }, null, 2)}\n`,
    );
    writeFixture(
      fixture.root,
      "config/contracts/document-profile-registry.json",
      `${JSON.stringify(fixtureRegistry(), null, 2)}\n`,
    );
    const featuredRoutes = Object.fromEntries(
      [
        ["ko", "/posts/entries/a-public/", "entries/a-public/index.md"],
        ["en", "/en/posts/entries/a-public/", "entries/a-public/index.en.md"],
      ].map(([lang, routePath, sourcePath]) => [
        routePath,
        { lang, routePath, sourcePath },
      ]),
    );
    // The publication pull request ships the disclosure; drafts get none.
    const byContent = {};
    if (withCanonicalSearchClassification)
      for (const relative of [
        "content/entries/a-public/index.md",
        "content/entries/a-public/index.en.md",
      ])
        byContent[relative] = {
          contentSha256: hash(
            fs.readFileSync(path.join(fixture.root, relative)),
          ),
          stage: "growing",
          sourceSha256: hash("synthetic source"),
          contributors: [
            { stage: "growing", sha256: hash("synthetic source") },
          ],
          assignment: WEB_SEARCH_ASSIGNMENT,
        };
    writeFixture(
      fixture.root,
      "src/generated/knowledge-disclosure.json",
      `${JSON.stringify({ sources: {}, historical: {}, byContent }, null, 2)}\n`,
    );
    writeFixture(
      fixture.root,
      "src/generated/route-map.json",
      `${JSON.stringify(featuredRoutes, null, 2)}\n`,
    );
    return fixture;
  } catch (error) {
    fixture.cleanup();
    throw error;
  }
}
