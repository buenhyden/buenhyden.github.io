import path from "node:path";
import { CONFIG_ROOT } from "../../../../scripts/lib/workspace/repository-layout.mjs";
import { afterEach, describe, expect, it, vi } from "vitest";

import { loadSiteConfig as loadRawSiteConfig } from "../../../../src/lib/config/site-config-loader";
import {
  createConfigLoaderTestHarness,
  DEFAULT_ATTRIBUTES_TOML,
  writeFile,
} from "./config-loader-test-harness";

const { cleanupTemporaryDirectories, loadSiteConfig, makeTemporaryDirectory } =
  createConfigLoaderTestHarness();

afterEach(cleanupTemporaryDirectories);

describe.each(["development", "production", "test"] as const)(
  "terminal config boundaries in %s",
  (env) => {
    it.each([
      ["0", 0],
      ["3", 3],
    ])("normalizes the taxonomy sample count %s to %s", (input, expected) => {
      const configDir = path.join(makeTemporaryDirectory(), "config");
      writeFile(
        path.join(configDir, "_default", "params.toml"),
        `[taxonomy]\nsampleSize = ${input}`,
      );
      expect(
        loadSiteConfig({ env, configDir }).params.taxonomy?.sampleSize,
      ).toBe(expected);
    });

    it.each(["2.8", "-1", '"invalid"', '"3"'])(
      "rejects an invalid explicit taxonomy sample count: %s",
      (input) => {
        const configDir = path.join(makeTemporaryDirectory(), "config");
        writeFile(
          path.join(configDir, "_default", "params.toml"),
          `[taxonomy]\nsampleSize = ${input}`,
        );
        expect(() => loadSiteConfig({ env, configDir })).toThrow(
          /Invalid taxonomy.sampleSize/,
        );
      },
    );

    it.each([".nan", ".inf"])(
      "rejects nonfinite taxonomy counts from YAML: %s",
      (input) => {
        const configDir = path.join(makeTemporaryDirectory(), "config");
        writeFile(
          path.join(configDir, "_default", "params.yml"),
          `taxonomy:\n  sampleSize: ${input}`,
        );
        expect(() => loadSiteConfig({ env, configDir })).toThrow(
          /Invalid taxonomy.sampleSize/,
        );
      },
    );

    it("defaults taxonomy settings only when absent and validates explicit rail modes", () => {
      const configDir = path.join(makeTemporaryDirectory(), "config");
      expect(loadSiteConfig({ env, configDir }).params.taxonomy).toMatchObject({
        sampleSize: 6,
        railMode: "sticky",
      });
      for (const railMode of ["inline", "sticky"]) {
        writeFile(
          path.join(configDir, "_default", "params.toml"),
          `[taxonomy]\nrailMode = "${railMode}"`,
        );
        expect(
          loadSiteConfig({ env, configDir }).params.taxonomy?.railMode,
        ).toBe(railMode);
      }
      writeFile(
        path.join(configDir, "_default", "params.toml"),
        '[taxonomy]\nrailMode = "unknown"',
      );
      expect(() => loadSiteConfig({ env, configDir })).toThrow(
        /Invalid taxonomy.railMode/,
      );
    });

    it("defaults the profile on and applies the selected environment toggle", () => {
      const configDir = path.join(makeTemporaryDirectory(), "config");
      expect(loadSiteConfig({ env, configDir }).params.profile?.enabled).toBe(
        true,
      );
      writeFile(
        path.join(configDir, "_default", "params.toml"),
        "[profile]\nenabled = true",
      );
      const layer = env === "production" ? "production" : "development";
      writeFile(
        path.join(configDir, layer, "params.toml"),
        "[profile]\nenabled = false",
      );
      expect(loadSiteConfig({ env, configDir }).params.profile?.enabled).toBe(
        false,
      );
    });

    it.each([
      '[profile]\nenabled = "false"',
      '[profile.subtitle]\ndefault = "Subtitle"\nenabled = false',
    ])(
      "keeps invalid or misnested toggle inputs from disabling the profile: %s",
      (input) => {
        const configDir = path.join(makeTemporaryDirectory(), "config");
        writeFile(path.join(configDir, "_default", "params.toml"), input);
        expect(loadSiteConfig({ env, configDir }).params.profile?.enabled).toBe(
          true,
        );
      },
    );

    it("rejects retired search modal copy in the selected layer", () => {
      const configDir = path.join(makeTemporaryDirectory(), "config");
      const layer = env === "production" ? "production" : "development";
      writeFile(
        path.join(configDir, layer, "attributes.toml"),
        '[uiText.searchModal]\nheading = "Retired modal"',
      );
      expect(() => loadSiteConfig({ env, configDir })).toThrow(
        "Retired frontend config settings: uiText.searchModal",
      );
    });

    it("projects bilingual names and titles while preserving legacy labels and menu metadata", () => {
      const configDir = path.join(makeTemporaryDirectory(), "config");
      writeFile(
        path.join(configDir, "_default", "menus.toml"),
        [
          "[[main]]",
          'identifier = "custom"',
          'name = "Custom legacy label"',
          'url = "/custom/"',
          'title = "Custom tooltip"',
          "weight = 20",
          "[[main]]",
          'identifier = "notes"',
          'name = { default = "Default notes", en = "English notes", ko = "한국어 기록" }',
          'url = "/notes/"',
          "weight = 10",
          "[[main]]",
          'name = { ko = "Missing default" }',
          'url = "/invalid/"',
        ].join("\n"),
      );
      expect(loadSiteConfig({ env, configDir }).menus?.main).toEqual([
        expect.objectContaining({
          identifier: "notes",
          name: "English notes",
          url: "/notes/",
          weight: 10,
          localizedName: {
            default: "Default notes",
            en: "English notes",
            ko: "한국어 기록",
          },
        }),
        expect.objectContaining({
          identifier: "custom",
          name: "Custom legacy label",
          title: "Custom tooltip",
          url: "/custom/",
          weight: 20,
        }),
      ]);
      const custom = loadSiteConfig({ env, configDir }).menus?.main?.[1];
      expect(custom?.localizedName).toBeUndefined();
      writeFile(
        path.join(configDir, "_default", "menus.toml"),
        [
          "[[main]]",
          'name = { default = "Fallback label", ko = "기본 기록" }',
          'url = "/fallback/"',
        ].join("\n"),
      );
      expect(loadSiteConfig({ env, configDir }).menus?.main?.[0]?.name).toBe(
        "Fallback label",
      );
    });

    it("normalizes search aliases and applies the selected layer's explicit search options", () => {
      const configDir = path.join(makeTemporaryDirectory(), "config");
      writeFile(
        path.join(configDir, "_default", "params.toml"),
        [
          "[fuseOpts]",
          "isCaseSensitive = false",
          "shouldSort = true",
          "location = 0",
          "distance = 1000",
          "threshold = 0.4",
          "minMatchCharLength = 0",
          'keys = ["title", "permalink", "summary", "content"]',
          "limit = 10",
        ].join("\n"),
      );
      expect(loadSiteConfig({ env, configDir }).params.fuseOpts).toEqual({
        isCaseSensitive: false,
        shouldSort: true,
        location: 0,
        distance: 1000,
        threshold: 0.4,
        minMatchCharLength: 0,
        keys: ["title", "urlPath", "description", "content"],
        limit: 10,
      });
      const layer = env === "production" ? "production" : "development";
      writeFile(
        path.join(configDir, layer, "params.toml"),
        "[fuseOpts]\nthreshold = 0.15\nlimit = 2",
      );
      expect(loadSiteConfig({ env, configDir }).params.fuseOpts).toMatchObject({
        threshold: 0.15,
        limit: 2,
        keys: ["title", "urlPath", "description", "content"],
      });
    });

    it.each(['threshold = "0.4"', "limit = 0", "obsoleteOption = true"])(
      "rejects invalid search options at the loader boundary: %s",
      (input) => {
        const configDir = path.join(makeTemporaryDirectory(), "config");
        writeFile(
          path.join(configDir, "_default", "params.toml"),
          `[fuseOpts]\n${input}`,
        );
        expect(() => loadSiteConfig({ env, configDir })).toThrow(
          /Invalid fuseOpts/,
        );
      },
    );

    it.each([
      "isCaseSensitive = false",
      "shouldSort = true",
      "location = 0",
      "distance = 1000",
      "threshold = 0.4",
      "minMatchCharLength = 0",
      'keys = ["title"]',
      "limit = 10",
    ])("rejects search options outside their table: %s", (input) => {
      const configDir = path.join(makeTemporaryDirectory(), "config");
      writeFile(path.join(configDir, "_default", "params.toml"), input);
      expect(() => loadSiteConfig({ env, configDir })).toThrow(
        /must be nested under fuseOpts/,
      );
    });
  },
);

describe("Section registry config", () => {
  it("allows section copy registries without a required neutral entry", () => {
    const configDir = path.join(makeTemporaryDirectory(), "config");
    writeFile(path.join(configDir, "_default", "attributes.toml"), "");

    expect(
      loadSiteConfig({ env: "development", configDir }).attributes,
    ).toEqual({});
  });

  it("exposes params.sections when declared", () => {
    const tempDir = makeTemporaryDirectory();
    const configDir = path.join(tempDir, "config");
    writeFile(
      path.join(configDir, "_default", "config.toml"),
      ['baseURL = "https://example.com/"'].join("\n"),
    );
    writeFile(
      path.join(configDir, "_default", "params.toml"),
      ['sections = ["blog", "til", "reviews"]'].join("\n"),
    );

    const site = loadSiteConfig({ env: "development", configDir });
    expect(site.params.sections).toEqual(["blog", "til", "reviews"]);
  });

  it("rejects retired home.featuredSections instead of using it as a registry", () => {
    const tempDir = makeTemporaryDirectory();
    const configDir = path.join(tempDir, "config");
    writeFile(
      path.join(configDir, "_default", "config.toml"),
      ['baseURL = "https://example.com/"'].join("\n"),
    );
    writeFile(
      path.join(configDir, "_default", "params.toml"),
      ["[home]", 'featuredSections = ["posts", "blog"]'].join("\n"),
    );

    expect(() => loadSiteConfig({ env: "development", configDir })).toThrow(
      "Retired frontend config settings: home.featuredSections",
    );
  });

  it("rejects the retired scalar home.featuredPost contract", () => {
    const tempDir = makeTemporaryDirectory();
    const configDir = path.join(tempDir, "config");
    writeFile(
      path.join(configDir, "_default", "config.toml"),
      ['baseURL = "https://example.com/"'].join("\n"),
    );
    writeFile(
      path.join(configDir, "_default", "params.toml"),
      ["[home]", 'featuredPost = "/blog/my-lead-essay/"'].join("\n"),
    );

    expect(() => loadSiteConfig({ env: "development", configDir })).toThrow(
      /home\.featuredPost.*localized route map/i,
    );
  });

  it("rejects a localized home lead map that omits a supported locale", () => {
    const tempDir = makeTemporaryDirectory();
    const configDir = path.join(tempDir, "config");
    writeFile(
      path.join(configDir, "_default", "config.toml"),
      ['baseURL = "https://example.com/"'].join("\n"),
    );
    writeFile(
      path.join(configDir, "_default", "params.toml"),
      [
        "[home]",
        'featuredPost = { default = "/blog/my-lead-essay/", ko = "/blog/my-lead-essay/" }',
      ].join("\n"),
    );

    expect(() => loadSiteConfig({ env: "production", configDir })).toThrow(
      /home\.featuredPost.*en/i,
    );
  });
});

describe("Repository frontend config contract", () => {
  const repositoryConfigDir = CONFIG_ROOT;
  const subtitle = {
    default:
      "백엔드, 플랫폼 및 DevOps 엔지니어. 기술 기록, 배움의 노트, 일상의 소회와 다양한 주제의 에세이를 모은 개인 서재를 가꿉니다.",
    ko: "백엔드, 플랫폼 및 DevOps 엔지니어. 기술 기록, 배움의 노트, 일상의 소회와 다양한 주제의 에세이를 모은 개인 서재를 가꿉니다.",
    en: "Backend, platform, and DevOps engineer. I keep a personal archive of technical notes, learning notes, daily records, and essays on a range of subjects.",
  };

  it.each(["development", "production", "test"] as const)(
    "loads repository workspace illustration fields directly in %s",
    (env) => {
      const profile = loadRawSiteConfig({
        env,
        configDir: repositoryConfigDir,
      }).params.profile;

      expect(profile?.imageUrl).toBe("/avatar/editorial-avatar.png");
      expect(profile?.imageWidth).toBe(120);
      expect(profile?.imageHeight).toBe(120);
      expect(profile?.subtitle).toEqual(subtitle);
    },
  );

  it("loads distinct portrait fields and a production override", () => {
    const configDir = path.join(makeTemporaryDirectory(), "config");
    const fixtureSubtitle = {
      default: "Default subtitle",
      ko: "Korean subtitle",
      en: "English subtitle",
    };
    writeFile(
      path.join(configDir, "_default", "params.toml"),
      [
        "[profile]",
        'imageUrl = "/avatar/distinct.webp"',
        "imageWidth = 231",
        "imageHeight = 147",
        "[profile.subtitle]",
        'default = "Default subtitle"',
        'ko = "Korean subtitle"',
        'en = "English subtitle"',
      ].join("\n"),
    );
    writeFile(
      path.join(configDir, "production", "params.toml"),
      [
        "[profile]",
        'imageUrl = "/avatar/production.webp"',
        "imageWidth = 240",
        "imageHeight = 180",
      ].join("\n"),
    );

    for (const env of ["development", "test"] as const) {
      const profile = loadSiteConfig({ env, configDir }).params.profile;
      expect(profile).toMatchObject({
        imageUrl: "/avatar/distinct.webp",
        imageWidth: 231,
        imageHeight: 147,
      });
      expect(profile?.subtitle).toEqual(fixtureSubtitle);
    }
    const productionProfile = loadSiteConfig({
      env: "production",
      configDir,
    }).params.profile;
    expect(productionProfile).toMatchObject({
      imageUrl: "/avatar/production.webp",
      imageWidth: 240,
      imageHeight: 180,
    });
    expect(productionProfile?.subtitle).toEqual(fixtureSubtitle);
  });

  it("shows why misnested portrait fields cannot satisfy the direct profile contract", () => {
    const configDir = path.join(makeTemporaryDirectory(), "config");
    writeFile(
      path.join(configDir, "_default", "params.toml"),
      [
        "[profile.subtitle]",
        'default = "Default subtitle"',
        'ko = "Korean subtitle"',
        'en = "English subtitle"',
        'imageUrl = "/avatar/misnested.webp"',
        "imageWidth = 231",
        "imageHeight = 147",
      ].join("\n"),
    );

    const profile = loadSiteConfig({
      env: "development",
      configDir,
    }).params.profile;
    expect(profile?.imageUrl).toBe("/avatar/editorial-avatar.png");
    expect(profile?.imageWidth).toBeUndefined();
    expect(profile?.imageHeight).toBeUndefined();
    expect(profile?.subtitle).toEqual({
      default: "Default subtitle",
      ko: "Korean subtitle",
      en: "English subtitle",
      imageUrl: "/avatar/misnested.webp",
    });
  });

  it("merges every runtime TOML layer without legacy surface settings", () => {
    const development = loadRawSiteConfig({
      env: "development",
      configDir: repositoryConfigDir,
    });
    const production = loadRawSiteConfig({
      env: "production",
      configDir: repositoryConfigDir,
    });

    expect(development).toMatchObject({
      env: "development",
      baseURL: "http://localhost:3000",
      paginate: 7,
      buildDrafts: true,
    });
    expect(production).toMatchObject({
      env: "production",
      baseURL: "https://buenhyden.github.io/",
      paginate: 7,
      buildDrafts: false,
      analytics: {
        googleAnalyticsId: "G-W8XTMYPTLC",
        siteVerificationTag: "",
      },
      ads: {
        googleAdsenseId: "ca-pub-3156423099418350",
        enabled: true,
      },
    });
    expect(development.params.defaultLanguageCode).toBe("ko");
    expect(development.params.supportedLanguages).toEqual(["ko", "en"]);
    expect(development.params.defaultTheme).toBe("auto");
    expect(development.params.sections).toEqual(["posts", "blog", "til"]);
    expect(development.params.home).toEqual({
      nowEntryCap: 8,
    });
    expect(production.params.home?.featuredPost).toBeUndefined();
    expect(development.params).not.toHaveProperty("discovery");
    expect(development.params.uiText).not.toHaveProperty("homeSurface");
    expect(development.params.uiText).not.toHaveProperty("recentEntries");
    expect(development.params.uiText).not.toHaveProperty("taxonomyModal");
    expect(development.params.uiText.mobileMenu).toHaveProperty("menuLabel", {
      default: "Menu",
      ko: "메뉴",
      en: "Menu",
    });
    expect(development.params.uiText.mobileMenu).not.toHaveProperty(
      "archiveNavigation",
    );
    expect(development.attributes.about.label).toEqual({
      default: "About",
      ko: "소개",
      en: "About",
    });
    expect(development.menus?.main?.map((item) => item.identifier)).toEqual([
      "posts",
      "blog",
      "til",
      "search",
      "about",
    ]);
  });

  it("reports every retired frontend key from a config layer", () => {
    const tempDir = makeTemporaryDirectory();
    const configDir = path.join(tempDir, "config");
    writeFile(
      path.join(configDir, "_default", "config.toml"),
      ['baseURL = "https://example.com/"'].join("\n"),
    );
    writeFile(
      path.join(configDir, "_default", "params.toml"),
      [
        "[home]",
        'featuredSections = ["posts"]',
        "showSectionCounts = true",
        "[home.recentHighlights]",
        'allowedSections = ["posts"]',
        "[home.readingPosture]",
        'title = "How to read"',
        "[discovery]",
        'mode = "archive-first"',
      ].join("\n"),
    );
    writeFile(
      path.join(configDir, "_default", "attributes.toml"),
      [
        DEFAULT_ATTRIBUTES_TOML,
        "[uiText.homeSurface]",
        'kicker = "Start here"',
        "[uiText.recentEntries]",
        'heading = "Recent entries"',
        "[uiText.taxonomyModal]",
        'categoriesTitle = "Categories"',
        "[uiText.mobileMenu]",
        'archiveNavigation = "Menu"',
      ].join("\n"),
    );

    expect(() => loadSiteConfig({ env: "development", configDir })).toThrow(
      "Retired frontend config settings: discovery, home.featuredSections, home.readingPosture, home.recentHighlights, home.showSectionCounts, uiText.homeSurface, uiText.mobileMenu.archiveNavigation, uiText.recentEntries, uiText.taxonomyModal",
    );
  });

  it("rejects an environment label that disagrees with the selected layer", () => {
    const tempDir = makeTemporaryDirectory();
    const configDir = path.join(tempDir, "config");
    writeFile(
      path.join(configDir, "_default", "config.toml"),
      ['baseURL = "https://example.com/"'].join("\n"),
    );
    writeFile(
      path.join(configDir, "development", "params.toml"),
      ['env = "production"'].join("\n"),
    );

    expect(() => loadSiteConfig({ env: "development", configDir })).toThrow(
      'Environment config label "production" does not match selected environment "development".',
    );
  });
});

it("loads default site config from an unrelated cwd", () => {
  const expected = loadRawSiteConfig({ configDir: CONFIG_ROOT });
  const cwd = vi.spyOn(process, "cwd").mockReturnValue("/unrelated/runtime");
  try {
    expect(loadRawSiteConfig()).toEqual(expected);
  } finally {
    cwd.mockRestore();
  }
});
