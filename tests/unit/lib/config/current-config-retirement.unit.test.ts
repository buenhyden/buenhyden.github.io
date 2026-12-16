import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { isNodeSelected } from "../../../../scripts/lib/content/content-selection.mjs";
import * as configApi from "../../../../src/lib/config/site-config";
import { loadSiteConfig } from "../../../../src/lib/config/site-config-loader";
import {
  createConfigLoaderTestHarness,
  DEFAULT_ATTRIBUTES_TOML,
  writeFile,
} from "./config-loader-test-harness";

const { cleanupTemporaryDirectories, makeTemporaryDirectory } =
  createConfigLoaderTestHarness();
afterEach(cleanupTemporaryDirectories);

function makeConfig() {
  const configDir = path.join(makeTemporaryDirectory(), "config");
  writeFile(
    path.join(configDir, "_default", "config.toml"),
    [
      'baseURL = "https://example.com/"',
      'title = "Config fixture"',
      'description = "Configuration boundary"',
      "paginate = 10",
      "buildDrafts = true",
    ].join("\n"),
  );
  writeFile(
    path.join(configDir, "production", "config.toml"),
    "buildDrafts = false",
  );
  writeFile(
    path.join(configDir, "_default", "attributes.toml"),
    DEFAULT_ATTRIBUTES_TOML,
  );
  return configDir;
}

const retiredUiCopy = [
  ["searchPage", "indexedEntries"],
  ["searchPage", "sections"],
  ["mobileMenu", "closeMenu"],
  ["mobileMenu", "series"],
  ["mobileMenu", "taxonomy"],
  ["mobileMenu", "sectionRail"],
  ["mobileMenu", "onThisPage"],
  ["mobileMenu", "sections"],
  ["seriesPage", "subtitle"],
  ["seriesPage", "heading"],
  ["seriesPage", "source"],
  ["seriesPage", "registryLabel"],
  ["searchSections", "home"],
] as const;
const retiredRegistry = [
  "neutral",
  "documentation",
  "knowledge",
  "search",
  "series",
] as const;
const currentRegistry = [
  "about",
  "blog",
  "tags",
  "categories",
  "posts",
  "til",
] as const;

describe.each(["development", "production", "test"] as const)(
  "current retirement boundary in %s",
  (env) => {
    const layer = env === "production" ? "production" : "development";

    it("defaults search section copy only for the three produced sections", () => {
      const configDir = makeConfig();
      expect(
        Object.keys(
          loadSiteConfig({ env, configDir }).params.uiText.searchSections,
        ),
      ).toEqual(["posts", "blog", "til"]);
    });

    it("loads current source search section copy only for produced sections", () => {
      const sections = loadSiteConfig({ env }).params.uiText.searchSections;
      expect(Object.keys(sections)).toEqual(["posts", "blog", "til"]);
      expect(sections.posts.ko).toBe("기술 노트");
      expect(sections.blog.en).toBe("Essays & journal");
      expect(sections.til.default).toBe("TIL");
    });

    it.each(
      retiredRegistry.flatMap((key) => [
        [key, key],
        [key, key.toUpperCase()],
        [key, `designSystem.${key.toUpperCase()}`],
      ]),
    )(
      "rejects the supported retired registry spelling %s at %s",
      (key, table) => {
        const configDir = makeConfig();
        writeFile(
          path.join(configDir, "_default", "attributes.toml"),
          `[${table}]\nlabel = "Retired copy"`,
        );
        const setting = table.startsWith("designSystem.")
          ? `designSystem.${key}`
          : key;
        expect(() => loadSiteConfig({ env, configDir })).toThrow(
          `Retired frontend config settings: ${setting}`,
        );
      },
    );

    it.each(
      currentRegistry.flatMap((key) => [
        [key, key],
        [key, key.toUpperCase()],
        [key, `designSystem.${key.toUpperCase()}`],
      ]),
    )(
      "rejects retired surfaces for normalized registry %s at %s",
      (key, table) => {
        const configDir = makeConfig();
        writeFile(
          path.join(configDir, "_default", "attributes.toml"),
          `[${table}]\nlabel = "Section copy"\nsurface = "blog"`,
        );
        const setting = table.startsWith("designSystem.")
          ? `designSystem.${key}`
          : key;
        expect(() => loadSiteConfig({ env, configDir })).toThrow(
          `Retired frontend config settings: ${setting}.surface`,
        );
      },
    );

    it.each(["POSTS", "designSystem.POSTS"])(
      "preserves active labels in the supported %s spelling",
      (table) => {
        const configDir = makeConfig();
        writeFile(
          path.join(configDir, "_default", "attributes.toml"),
          `[${table}]\nlabel = "Technical notes"\ndescription = "Current section copy"`,
        );
        expect(loadSiteConfig({ env, configDir }).attributes).toEqual({
          posts: {
            label: { default: "Technical notes" },
            description: { default: "Current section copy" },
          },
        });
      },
    );

    it.each([
      ["authorTimeZone", 'authorTimeZone = "Asia/Seoul"'],
      ["assets.safari_pinned_tab", '[assets]\nsafari_pinned_tab = "/mask.png"'],
      ["image", '[image]\nimagePaths = ["images"]'],
      ["image", '[image]\ndefaultThumbnail = "/default.png"'],
      ["blog", '[blog]\ndefaultThumbnail = "/blog.png"'],
      ["documentation", '[documentation]\ndefaultThumbnail = "/notes.png"'],
      ["layout.pageMaxWidth", '[layout]\npageMaxWidth = "1360px"'],
      [
        "taxonomy.primaryTaxonomy",
        '[taxonomy]\nprimaryTaxonomy = "categories"',
      ],
    ])(
      "rejects retired params %s in an environment override",
      (setting, input) => {
        const configDir = makeConfig();
        writeFile(path.join(configDir, layer, "params.toml"), input);
        expect(() => loadSiteConfig({ env, configDir })).toThrow(
          `Retired frontend config settings: ${setting}`,
        );
      },
    );

    it.each(retiredRegistry)("rejects the retired %s copy registry", (key) => {
      const configDir = makeConfig();
      writeFile(
        path.join(configDir, layer, "attributes.toml"),
        `[designSystem.${key}]\nlabel = "Retired label"`,
      );
      expect(() => loadSiteConfig({ env, configDir })).toThrow(
        new RegExp(
          `Retired frontend config settings:.*designSystem\\.${key}(?:,|$)`,
        ),
      );
    });

    it.each([...retiredRegistry, ...currentRegistry])(
      "rejects the retired %s.surface dispatch",
      (key) => {
        const configDir = makeConfig();
        writeFile(
          path.join(configDir, layer, "attributes.toml"),
          `[designSystem.${key}]\nsurface = "blog"\nlabel = "Legacy surface"`,
        );
        expect(() => loadSiteConfig({ env, configDir })).toThrow(
          new RegExp(
            `Retired frontend config settings:.*designSystem\\.${key}\\.surface`,
          ),
        );
      },
    );

    it.each(retiredUiCopy)("rejects retired uiText.%s.%s", (group, key) => {
      const configDir = makeConfig();
      writeFile(
        path.join(configDir, layer, "attributes.toml"),
        `[uiText.${group}]\n${key} = "Unused copy"`,
      );
      expect(() => loadSiteConfig({ env, configDir })).toThrow(
        `Retired frontend config settings: uiText.${group}.${key}`,
      );
    });

    it.each([
      "about",
      "posts",
      "blog",
      "til",
      "search",
      "series",
      "tags",
      "categories",
    ])("rejects the retired attribute on menu %s", (identifier) => {
      const configDir = makeConfig();
      writeFile(
        path.join(configDir, layer, "menus.toml"),
        [
          "[[main]]",
          `identifier = "${identifier}"`,
          'name = "Fixture"',
          `url = "/${identifier}/"`,
          'attribute = "blog"',
        ].join("\n"),
      );
      expect(() => loadSiteConfig({ env, configDir })).toThrow(
        /Retired frontend config settings:.*menus\.main\[0\]\.attribute/,
      );
    });

    it.each(["series", "tags", "categories"])(
      "rejects the retired auxiliary menu %s",
      (identifier) => {
        const configDir = makeConfig();
        writeFile(
          path.join(configDir, layer, "menus.toml"),
          [
            "[[main]]",
            `identifier = "${identifier}"`,
            'name = "Old tool"',
            `url = "/${identifier}/"`,
          ].join("\n"),
        );
        expect(() => loadSiteConfig({ env, configDir })).toThrow(
          /Retired frontend config settings:.*menus\.main\[0\]/,
        );
      },
    );

    it.each(["about", "search"])(
      "rejects a nonconsuming family on menu %s",
      (identifier) => {
        const configDir = makeConfig();
        writeFile(
          path.join(configDir, layer, "menus.toml"),
          [
            "[[main]]",
            `identifier = "${identifier}"`,
            'name = "Fixture"',
            `url = "/${identifier}/"`,
            'family = "blog"',
          ].join("\n"),
        );
        expect(() => loadSiteConfig({ env, configDir })).toThrow(
          /Retired frontend config settings:.*menus\.main\[0\]\.family/,
        );
      },
    );

    it.each(["blog", "documentation", "knowledge"])(
      "keeps the actual %s section family independent of the label registry",
      (family) => {
        const configDir = makeConfig();
        writeFile(path.join(configDir, "_default", "attributes.toml"), "");
        writeFile(
          path.join(configDir, layer, "menus.toml"),
          [
            "[[main]]",
            'identifier = "posts"',
            'name = "A custom label"',
            'url = "/posts/"',
            `family = "${family}"`,
          ].join("\n"),
        );
        const site = loadSiteConfig({ env, configDir });
        expect(site.attributes).toEqual({});
        expect(configApi.getLayoutFamily("/posts/topic/", site)).toBe(family);
        expect(site.menus?.main?.[0]?.name).toBe("A custom label");
      },
    );

    it.each(["about", "neutral", "unknown", ""])(
      "rejects the unsupported section family %s",
      (family) => {
        const configDir = makeConfig();
        writeFile(
          path.join(configDir, layer, "menus.toml"),
          [
            "[[main]]",
            'identifier = "posts"',
            'name = "Fixture"',
            'url = "/posts/"',
            `family = "${family}"`,
          ].join("\n"),
        );
        expect(() => loadSiteConfig({ env, configDir })).toThrow(
          /Invalid menu family/,
        );
      },
    );

    it("asserts buildDrafts against the actual editorial selection policy", () => {
      const configDir = makeConfig();
      const site = loadSiteConfig({ env, configDir });
      const profile = env === "production" ? "production" : "development";
      const draft = { meta: { draft: true }, sourcePath: "fixture/draft.md" };
      const published = {
        meta: { draft: false },
        sourcePath: "fixture/published.md",
      };
      expect(site.buildDrafts).toBe(env !== "production");
      expect(isNodeSelected(draft, profile)).toBe(site.buildDrafts);
      expect(isNodeSelected(published, profile)).toBe(true);
      writeFile(
        path.join(configDir, layer, "config.toml"),
        `buildDrafts = ${env === "production"}`,
      );
      expect(() => loadSiteConfig({ env, configDir })).toThrow(
        /Invalid buildDrafts.*editorial selection policy/,
      );
      expect(isNodeSelected(draft, "production")).toBe(false);
    });

    it("keeps the enabled and collapsed TOC defaults with explicit overrides", () => {
      const configDir = makeConfig();
      expect(loadSiteConfig({ env, configDir }).params.showDefault.toc).toEqual(
        { enabled: true, tocOpen: false },
      );
      writeFile(
        path.join(configDir, layer, "params.toml"),
        "[showDefault.toc]\nenabled = false\ntocOpen = true",
      );
      expect(loadSiteConfig({ env, configDir }).params.showDefault.toc).toEqual(
        { enabled: false, tocOpen: true },
      );
    });
  },
);

it("does not recreate retired DTO fields or the unused menu attribute API", () => {
  const configDir = makeConfig();
  const site = loadSiteConfig({ env: "development", configDir });
  for (const key of ["authorTimeZone", "image", "blog", "documentation"])
    expect(site.params).not.toHaveProperty(key);
  expect(site.params.assets).not.toHaveProperty("safari_pinned_tab");
  expect(site).not.toHaveProperty("taxonomy");
  expect(site.layout).not.toHaveProperty("pageMaxWidth");
  for (const [group, key] of retiredUiCopy)
    expect(site.params.uiText[group]).not.toHaveProperty(key);
  expect(configApi).not.toHaveProperty("getLayoutAttribute");
});

it("loads exactly the six active section copy registries and five authored menus", () => {
  const site = loadSiteConfig({ env: "production" });
  expect(Object.keys(site.attributes).sort()).toEqual(
    [...currentRegistry].sort(),
  );
  for (const attribute of Object.values(site.attributes)) {
    expect(attribute).not.toHaveProperty("surface");
    expect(attribute.label.default).toBeTruthy();
    expect(attribute.description?.default).toBeTruthy();
  }
  expect(site.menus?.main?.map(({ identifier }) => identifier)).toEqual([
    "posts",
    "blog",
    "til",
    "search",
    "about",
  ]);
  for (const item of site.menus?.main ?? [])
    expect(item).not.toHaveProperty("attribute");
  expect(site.params.showDefault.toc).toEqual({
    enabled: true,
    tocOpen: false,
  });
  expect(site).not.toHaveProperty("taxonomy");
  expect(site.layout).not.toHaveProperty("pageMaxWidth");
});
