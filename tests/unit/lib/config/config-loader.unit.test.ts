import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  createConfigLoaderTestHarness,
  writeFile,
} from "./config-loader-test-harness";

const { cleanupTemporaryDirectories, loadSiteConfig, makeTemporaryDirectory } =
  createConfigLoaderTestHarness();

afterEach(cleanupTemporaryDirectories);

describe("Config Loader", () => {
  it.each([
    ["top-level prototype setter", "__proto__:\n  author: injected"],
    ["nested prototype setter", "profile:\n  __proto__:\n    enabled: true"],
    ["nested constructor", "profile:\n  constructor:\n    enabled: true"],
    ["nested prototype", "profile:\n  prototype:\n    enabled: true"],
    [
      "array item prototype",
      "socialIcons:\n  - name: github\n    __proto__:\n      url: https://example.com",
    ],
    [
      "aliased unsafe mapping",
      "profile: &settings\n  __proto__:\n    enabled: true\nhome: *settings",
    ],
  ])("rejects dangerous YAML keys in %s", (_label, content) => {
    const configDir = path.join(makeTemporaryDirectory(), "config");
    writeFile(path.join(configDir, "_default", "params.yml"), content);
    expect(() => loadSiteConfig({ env: "development", configDir })).toThrow(
      /Failed to parse YAML config/,
    );
  });

  it.each(["config", "params", "menus", "attributes"])(
    "rejects unsafe keys in development %s YAML",
    (name) => {
      const configDir = path.join(makeTemporaryDirectory(), "config");
      writeFile(
        path.join(configDir, "development", `${name}.yml`),
        "safe:\n  constructor: bad",
      );
      expect(() => loadSiteConfig({ env: "development", configDir })).toThrow(
        /Failed to parse YAML config/,
      );
    },
  );

  it("rejects unsafe preferred YAML instead of falling back to valid TOML", () => {
    const configDir = path.join(makeTemporaryDirectory(), "config");
    writeFile(
      path.join(configDir, "_default", "params.yml"),
      "__proto__:\n  author: injected",
    );
    writeFile(
      path.join(configDir, "_default", "params.toml"),
      'author = "safe"',
    );
    expect(() => loadSiteConfig({ env: "development", configDir })).toThrow(
      /Failed to parse YAML config/,
    );
  });
  it.each([
    ["duplicate scalar", 'author = "first"\nauthor = "second"'],
    ["duplicate inline key", "profile = { enabled = true, enabled = false }"],
    ["duplicate table", '[profile]\nenabled = true\n[profile]\ntitle = "x"'],
    [
      "duplicate table with dotted whitespace",
      '[profile.title]\nko = "first"\n[profile . title]\nen = "second"',
    ],
    ["quoted duplicate key", 'author = "first"\n"author" = "second"'],
    [
      "quoted inline duplicate",
      'profile = { enabled = true, "enabled" = false }',
    ],
    ["unsupported dotted key", "profile.enabled = true"],
    ["prototype setter key", '__proto__ = "x"'],
    ["constructor key", 'constructor = "x"'],
    ["prototype key", 'prototype = "x"'],
    ["prototype inline key", 'profile = { __proto__ = "x" }'],
    ["constructor table component", "[profile.constructor]\nenabled = true"],
    ["prototype table root", "[__proto__.nested]\nenabled = true"],
    ["constructor array table", '[[constructor]]\nname = "x"'],
    [
      "unsupported dotted array table",
      '[[future.items]]\nname = "x"\n[future.items]\nname = "y"',
    ],
    ["scalar replaced by table", 'profile = "x"\n[profile]\nenabled = true'],
    [
      "inline table reopened",
      'profile = { enabled = true }\n[profile]\ntitle = "x"',
    ],
    [
      "duplicate array item key",
      '[[socialIcons]]\nname = "github"\nname = "rss"',
    ],
    [
      "array conflicts with scalar",
      'socialIcons = "x"\n[[socialIcons]]\nname = "github"',
    ],
  ])("rejects TOML %s within a single config layer", (_label, content) => {
    const configDir = path.join(makeTemporaryDirectory(), "config");
    writeFile(path.join(configDir, "_default", "params.toml"), content);
    expect(() => loadSiteConfig({ env: "development", configDir })).toThrow(
      /Failed to parse TOML config/,
    );
  });

  it("allows distinct array entries and separate TOML layers to override", () => {
    const configDir = path.join(makeTemporaryDirectory(), "config");
    writeFile(
      path.join(configDir, "_default", "params.toml"),
      '[profile]\nenabled = true\n[[socialIcons]]\nname = "github"\nurl = "https://example.com/a"\n[[socialIcons]]\nname = "rss"\nurl = "https://example.com/b"',
    );
    writeFile(
      path.join(configDir, "development", "params.toml"),
      "[profile]\nenabled = false",
    );
    const site = loadSiteConfig({ env: "development", configDir });
    expect(site.params.profile?.enabled).toBe(false);
    expect(site.params.socialIcons).toHaveLength(2);
  });
  it("YAML wins over TOML when both exist", () => {
    const tempDir = makeTemporaryDirectory();
    const configDir = path.join(tempDir, "config");

    writeFile(
      path.join(configDir, "_default", "config.yml"),
      ['baseURL: "https://from-yaml.example/"', "paginate: 5"].join("\n"),
    );
    writeFile(
      path.join(configDir, "_default", "config.toml"),
      ['baseURL = "https://from-toml.example/"', "paginate = 99"].join("\n"),
    );

    const site = loadSiteConfig({ env: "development", configDir });
    expect(site.baseURL).toBe("https://from-yaml.example/");
    expect(site.paginate).toBe(5);
  });

  it("environment config overrides _default values", () => {
    const tempDir = makeTemporaryDirectory();
    const configDir = path.join(tempDir, "config");

    writeFile(
      path.join(configDir, "_default", "config.yml"),
      ['baseURL: "https://default.example/"', "paginate: 10"].join("\n"),
    );
    writeFile(
      path.join(configDir, "production", "config.yml"),
      ['baseURL: "https://prod.example/"', "paginate: 30"].join("\n"),
    );

    const site = loadSiteConfig({ env: "production", configDir });
    expect(site.baseURL).toBe("https://prod.example/");
    expect(site.paginate).toBe(30);
  });

  it("uses paginate from the _default config layer", () => {
    const tempDir = makeTemporaryDirectory();
    const configDir = path.join(tempDir, "config");

    writeFile(
      path.join(configDir, "_default", "config.yml"),
      [
        "baseURL: https://example.com/",
        "paginate: 10",
        "buildDrafts: true",
      ].join("\n"),
    );

    const site = loadSiteConfig({ env: "development", configDir });
    expect(site.paginate).toBe(10);
  });

  it("uses merged buildDrafts from development config", () => {
    const tempDir = makeTemporaryDirectory();
    const configDir = path.join(tempDir, "config");

    writeFile(
      path.join(configDir, "_default", "config.toml"),
      [
        'baseURL = "https://example.com/"',
        "paginate = 10",
        "buildDrafts = false",
      ].join("\n"),
    );
    writeFile(
      path.join(configDir, "development", "config.toml"),
      ["buildDrafts = true"].join("\n"),
    );

    const site = loadSiteConfig({ env: "development", configDir });
    expect(site.buildDrafts).toBe(true);
  });

  it("uses merged buildDrafts from production config", () => {
    const tempDir = makeTemporaryDirectory();
    const configDir = path.join(tempDir, "config");

    writeFile(
      path.join(configDir, "_default", "config.toml"),
      ['baseURL = "https://default.example/"', "buildDrafts = true"].join("\n"),
    );
    writeFile(
      path.join(configDir, "production", "config.toml"),
      ['baseURL = "https://prod.example/"', "buildDrafts = false"].join("\n"),
    );

    const site = loadSiteConfig({ env: "production", configDir });
    expect(site.baseURL).toBe("https://prod.example/");
    expect(site.buildDrafts).toBe(false);
  });

  it("loads imageOptimization defaults when config is missing", () => {
    const tempDir = makeTemporaryDirectory();
    const configDir = path.join(tempDir, "config");

    writeFile(
      path.join(configDir, "_default", "config.toml"),
      ['baseURL = "https://example.com/"'].join("\n"),
    );

    const site = loadSiteConfig({ env: "development", configDir });
    expect(site.params.imageOptimization).toEqual({
      enabled: true,
      sourceExtensions: ["png", "jpg", "jpeg"],
      preferredFormats: ["avif", "webp"],
      webpQuality: 80,
      webpEffort: 6,
      avifQuality: 65,
      avifEffort: 4,
    });
  });

  it("merges imageOptimization values from params.toml", () => {
    const tempDir = makeTemporaryDirectory();
    const configDir = path.join(tempDir, "config");

    writeFile(
      path.join(configDir, "_default", "config.toml"),
      ['baseURL = "https://example.com/"'].join("\n"),
    );
    writeFile(
      path.join(configDir, "_default", "params.toml"),
      [
        "[imageOptimization]",
        "enabled = true",
        'sourceExtensions = ["png"]',
        'preferredFormats = ["webp"]',
        "webpQuality = 70",
        "webpEffort = 5",
      ].join("\n"),
    );
    writeFile(
      path.join(configDir, "production", "params.toml"),
      [
        "[imageOptimization]",
        "enabled = false",
        "avifQuality = 60",
        "avifEffort = 3",
      ].join("\n"),
    );

    const site = loadSiteConfig({ env: "production", configDir });
    expect(site.params.imageOptimization).toEqual({
      enabled: false,
      sourceExtensions: ["png"],
      preferredFormats: ["webp"],
      webpQuality: 70,
      webpEffort: 5,
      avifQuality: 60,
      avifEffort: 3,
    });
  });

  it("applies the recent posts default", () => {
    const tempDir = makeTemporaryDirectory();
    const configDir = path.join(tempDir, "config");

    writeFile(
      path.join(configDir, "_default", "config.toml"),
      ['baseURL = "https://example.com/"'].join("\n"),
    );

    const site = loadSiteConfig({ env: "development", configDir });
    expect(site.params.recentPostsCount).toBe(10);
  });

  it("normalizes configured charset from params.toml", () => {
    const tempDir = makeTemporaryDirectory();
    const configDir = path.join(tempDir, "config");

    writeFile(
      path.join(configDir, "_default", "config.toml"),
      ['baseURL = "https://example.com/"'].join("\n"),
    );
    writeFile(
      path.join(configDir, "_default", "params.toml"),
      ['charset = "utf-8"'].join("\n"),
    );

    const site = loadSiteConfig({ env: "development", configDir });
    expect(site.params.charset).toBe("UTF-8");
  });

  it("falls back to UTF-8 when charset is missing", () => {
    const tempDir = makeTemporaryDirectory();
    const configDir = path.join(tempDir, "config");

    writeFile(
      path.join(configDir, "_default", "config.toml"),
      ['baseURL = "https://example.com/"'].join("\n"),
    );

    const site = loadSiteConfig({ env: "development", configDir });
    expect(site.params.charset).toBe("UTF-8");
  });

  it("applies active defaults without rebuilding retired frontend contracts", () => {
    const tempDir = makeTemporaryDirectory();
    const configDir = path.join(tempDir, "config");

    writeFile(
      path.join(configDir, "_default", "config.toml"),
      ['baseURL = "https://example.com/"'].join("\n"),
    );

    const site = loadSiteConfig({ env: "development", configDir });
    expect("designSystem" in site.params).toBe(false);
    expect(site.params.home).toEqual({ nowEntryCap: 6 });
    expect(site.params.uiText).not.toHaveProperty("homeSurface");
    expect(site.params.uiText).not.toHaveProperty("recentEntries");
    expect(site.params).not.toHaveProperty("discovery");
    expect(site.params.taxonomy).toMatchObject({
      sampleSize: 6,
      showCounts: true,
      railMode: "sticky",
    });
    expect(site.params.article).toMatchObject({
      relatedPostsCount: 5,
    });
    expect(site.params.about).toMatchObject({
      moduleOrder: ["profile", "body", "projects", "experiences", "skills"],
      showLandingBody: true,
      featuredLinks: ["#projects", "#experiences", "#skills"],
    });
  });

  it("preserves configured legacy About featuredLinks for runtime normalization", () => {
    const tempDir = makeTemporaryDirectory();
    const configDir = path.join(tempDir, "config");

    writeFile(
      path.join(configDir, "_default", "config.toml"),
      ['baseURL = "https://example.com/"'].join("\n"),
    );
    writeFile(
      path.join(configDir, "_default", "params.toml"),
      [
        "[about]",
        'featuredLinks = ["/about/projects/", "/about/experiences/", "/about/skills/"]',
      ].join("\n"),
    );

    const site = loadSiteConfig({ env: "development", configDir });
    expect(site.params.about?.featuredLinks).toEqual([
      "/about/projects/",
      "/about/experiences/",
      "/about/skills/",
    ]);
  });

  it("loads locale-owned editorial home leads without a latest-post fallback", () => {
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
        "nowEntryCap = 3",
        'featuredPost = { default = "/blog/ko-lead/", ko = "/blog/ko-lead/", en = "/en/blog/en-lead/" }',
      ].join("\n"),
    );

    const site = loadSiteConfig({ env: "production", configDir });
    expect(site.params.home).toEqual({
      nowEntryCap: 3,
      featuredPost: {
        default: "/blog/ko-lead/",
        ko: "/blog/ko-lead/",
        en: "/en/blog/en-lead/",
      },
    });
  });

  it("parses config-owned attributes from attributes.toml designSystem", () => {
    const tempDir = makeTemporaryDirectory();
    const configDir = path.join(tempDir, "config");

    writeFile(
      path.join(configDir, "_default", "config.toml"),
      ['baseURL = "https://example.com/"'].join("\n"),
    );
    writeFile(
      path.join(configDir, "_default", "attributes.toml"),
      [
        "[designSystem.blog]",
        'label = { default = "Publishing", ko = "발행", en = "Publishing" }',
      ].join("\n"),
    );

    const site = loadSiteConfig({ env: "development", configDir });
    expect(site.attributes.blog).toEqual({
      label: {
        default: "Publishing",
        ko: "발행",
        en: "Publishing",
      },
      description: undefined,
    });
    expect("designSystem" in site.params).toBe(false);
  });

  it("deep merges environment attributes over _default attributes", () => {
    const tempDir = makeTemporaryDirectory();
    const configDir = path.join(tempDir, "config");

    writeFile(
      path.join(configDir, "_default", "config.toml"),
      ['baseURL = "https://example.com/"'].join("\n"),
    );
    writeFile(
      path.join(configDir, "_default", "attributes.toml"),
      [
        "[designSystem.blog]",
        'label = { default = "Blog", ko = "블로그", en = "Blog" }',
      ].join("\n"),
    );
    writeFile(
      path.join(configDir, "production", "attributes.toml"),
      [
        "[designSystem.blog]",
        'label = { default = "Publishing", ko = "발행", en = "Publishing" }',
      ].join("\n"),
    );

    const site = loadSiteConfig({ env: "production", configDir });
    expect(site.attributes.blog).toEqual({
      label: {
        default: "Publishing",
        ko: "발행",
        en: "Publishing",
      },
      description: undefined,
    });
  });

  it("rejects the retired home reading-posture setting", () => {
    const tempDir = makeTemporaryDirectory();
    const configDir = path.join(tempDir, "config");

    writeFile(
      path.join(configDir, "_default", "config.toml"),
      ['baseURL = "https://example.com/"'].join("\n"),
    );
    writeFile(
      path.join(configDir, "_default", "params.toml"),
      [
        "[home.readingPosture]",
        'title = { default = "Reading posture", ko = "읽기 자세", en = "Reading posture" }',
        "",
        "[home.readingPosture.items]",
        'ko = ["첫 번째 줄", "두 번째 줄"]',
        'en = ["First line", "Second line"]',
      ].join("\n"),
    );

    expect(() => loadSiteConfig({ env: "development", configDir })).toThrow(
      "Retired frontend config settings: home.readingPosture",
    );
  });

  it("merges renewal overrides from params.toml", () => {
    const tempDir = makeTemporaryDirectory();
    const configDir = path.join(tempDir, "config");

    writeFile(
      path.join(configDir, "_default", "config.toml"),
      ['baseURL = "https://example.com/"'].join("\n"),
    );
    writeFile(
      path.join(configDir, "_default", "params.toml"),
      [
        "[taxonomy]",
        "sampleSize = 9",
        "showCounts = false",
        'railMode = "inline"',
        "[article]",
        "relatedPostsCount = 7",
        "[about]",
        'moduleOrder = ["profile", "body", "skills"]',
        "showLandingBody = false",
      ].join("\n"),
    );

    const site = loadSiteConfig({ env: "development", configDir });
    expect("designSystem" in site.params).toBe(false);
    expect(site.params.taxonomy).toMatchObject({
      sampleSize: 9,
      showCounts: false,
      railMode: "inline",
    });
    expect(site.params.article).toMatchObject({
      relatedPostsCount: 7,
    });
    expect(site.params.about).toMatchObject({
      moduleOrder: ["profile", "body", "skills"],
      showLandingBody: false,
    });
  });

  it("loads configured runtime surfaces from TOML", () => {
    const tempDir = makeTemporaryDirectory();
    const configDir = path.join(tempDir, "config");

    writeFile(
      path.join(configDir, "_default", "config.toml"),
      [
        'baseURL = "https://example.com/"',
        "paginate = 12",
        'title = "Plain title"',
        'description = "Plain description"',
      ].join("\n"),
    );
    writeFile(
      path.join(configDir, "_default", "params.toml"),
      [
        'defaultLanguage = "en"',
        'supportedLanguages = ["ko"]',
        "defaultTheme = light",
        "availability = available",
        "newsletterEnabled = true",
        'DateFormat = "2006-01-02"',
        'languageAltTitle = "English"',
        'author = "HY"',
        "recentPostsCount = 3",
        "",
        "[assets]",
        'favicon = "/favicon.ico"',
        "disableHLJS = true",
        "",
        "[profile]",
        "enabled = true",
        'title = "Profile"',
        'subtitle = "Subtitle"',
        'bioSource = "about-landing"',
        'imageUrl = "/me.png"',
        "imageWidth = 120",
        "imageHeight = 120",
        'imageTitle = "Portrait"',
        "",
        "[label]",
        'text = "Home"',
        'icon = "/icon.svg"',
        "iconHeight = 24",
        "",
        "[[socialIcons]]",
        'name = "github"',
        'url = "https://github.com/example"',
        "",
        "[[socialIcons]]",
        'name = ""',
        'url = "https://example.com/ignored"',
        "",
        "[home]",
        "nowEntryCap = 2",
        "[taxonomy]",
        "sampleSize = 0",
        "showCounts = false",
        'railMode = "inline"',
        "",
        "[article]",
        "relatedPostsCount = 0",
        "",
        "[about]",
        'moduleOrder = ["invalid", "skills", "body"]',
        "showLandingBody = true",
        "featuredLinks = []",
        "",
        "[assetResolution]",
        'mode = "global-first"',
        'globalRoots = ["static"]',
        "allowSiblingAssets = false",
        "",
        "[analytics]",
        'googleAnalyticsId = "G-TEST"',
        'siteVerificationTag = "verify"',
        "",
        "[ads]",
        'googleAdsenseId = "ca-pub-test"',
        "enabled = true",
        "",
        "[layout]",
        'maxWidth = "1440px"',
        'gutterX = "2rem"',
        'tocWidth = "18rem"',
        'contentMaxWidth = "760px"',
        "",
        "[giscus]",
        'repo = "owner/repo"',
        'repoID = "repo-id"',
        'category = "Announcements"',
        'categoryID = "category-id"',
        'mapping = "title"',
        'inputPosition = "top"',
      ].join("\n"),
    );
    writeFile(
      path.join(configDir, "_default", "menus.toml"),
      [
        "[[main]]",
        'name = "Second"',
        'url = "/second/"',
        "weight = 20",
        "",
        "[[main]]",
        'name = "First"',
        'url = "/posts/"',
        "weight = 10",
        'family = "documentation"',
        "",
        "[[main]]",
        'name = "Ignored"',
      ].join("\n"),
    );

    const site = loadSiteConfig({ env: "development", configDir });

    expect(site.title).toEqual({ default: "Plain title" });
    expect(site.description).toEqual({ default: "Plain description" });
    expect(site.paginate).toBe(12);
    expect(site.params.defaultLanguageCode).toBe("en");
    expect(site.params.supportedLanguages).toEqual(["en", "ko"]);
    expect(site.params.defaultTheme).toBe("light");
    expect(site.params.availability).toBe("available");
    expect(site.params.label?.iconHeight).toBe(24);
    expect(site.params.socialIcons).toEqual([
      { name: "github", url: "https://github.com/example" },
    ]);
    expect(site.params.home).toEqual({ nowEntryCap: 2 });

    expect(site.params.taxonomy?.sampleSize).toBe(0);
    expect(site.params.article?.relatedPostsCount).toBe(1);
    expect(site.params.about?.moduleOrder).toEqual(["skills", "body"]);
    expect(site.params.about?.featuredLinks).toEqual([
      "#projects",
      "#experiences",
      "#skills",
    ]);
    expect(site.params.assetResolution).toEqual({
      mode: "global-first",
      globalRoots: ["static"],
      allowSiblingAssets: false,
    });
    expect(site.analytics.googleAnalyticsId).toBe("G-TEST");
    expect(site.ads.enabled).toBe(true);
    expect(site.layout).toMatchObject({
      maxWidth: "1440px",
      gutterX: "2rem",
      tocWidth: "18rem",
    });
    expect(site.giscus).toEqual({
      repo: "owner/repo",
      repoID: "repo-id",
      category: "Announcements",
      categoryID: "category-id",
      mapping: "title",
      inputPosition: "top",
    });
    expect(site.menus?.main?.map((item) => item.name)).toEqual([
      "First",
      "Second",
    ]);
  });

  it("ignores incomplete giscus config", () => {
    const tempDir = makeTemporaryDirectory();
    const configDir = path.join(tempDir, "config");

    writeFile(
      path.join(configDir, "_default", "config.toml"),
      ['baseURL = "https://example.com/"'].join("\n"),
    );
    writeFile(
      path.join(configDir, "_default", "params.toml"),
      ["[giscus]", 'repo = "owner/repo"'].join("\n"),
    );

    const site = loadSiteConfig({ env: "development", configDir });
    expect(site.giscus).toBeUndefined();
  });

  it.each([
    [["[engagement]", 'apiBase = ""'], undefined],
    [
      ["[engagement]", 'apiBase = "https://api.example.dev/"'],
      { apiBase: "https://api.example.dev" },
    ],
    [
      [
        "[engagement]",
        'apiBase = "https://api.example.dev"',
        'turnstileSiteKey = "0x4AAA"',
      ],
      { apiBase: "https://api.example.dev", turnstileSiteKey: "0x4AAA" },
    ],
  ])("reads engagement config %#", (lines, expected) => {
    const tempDir = makeTemporaryDirectory();
    const configDir = path.join(tempDir, "config");
    writeFile(
      path.join(configDir, "_default", "config.toml"),
      ['baseURL = "https://example.com/"'].join("\n"),
    );
    writeFile(
      path.join(configDir, "_default", "params.toml"),
      lines.join("\n"),
    );

    const site = loadSiteConfig({ env: "development", configDir });
    expect(site.engagement).toEqual(expected);
  });

  it.each([
    "http://api.example.dev",
    "https://api.example.dev/?x=1",
    "not a url",
  ])("rejects engagement.apiBase %s", (apiBase) => {
    const tempDir = makeTemporaryDirectory();
    const configDir = path.join(tempDir, "config");
    writeFile(
      path.join(configDir, "_default", "config.toml"),
      ['baseURL = "https://example.com/"'].join("\n"),
    );
    writeFile(
      path.join(configDir, "_default", "params.toml"),
      ["[engagement]", `apiBase = "${apiBase}"`].join("\n"),
    );

    expect(() => loadSiteConfig({ env: "development", configDir })).toThrow(
      /Invalid engagement.apiBase/,
    );
  });

  it("throws a useful error for unsupported TOML values", () => {
    const tempDir = makeTemporaryDirectory();
    const configDir = path.join(tempDir, "config");

    writeFile(
      path.join(configDir, "_default", "config.toml"),
      ['baseURL = "https://example.com/"'].join("\n"),
    );
    writeFile(
      path.join(configDir, "_default", "params.toml"),
      ["unsupported = @@@@"].join("\n"),
    );

    expect(() => loadSiteConfig({ env: "development", configDir })).toThrow(
      /Failed to parse TOML config:/,
    );
  });

  it("throws a useful error for invalid TOML arrays and inline tables", () => {
    const arrayTempDir = makeTemporaryDirectory();
    const arrayConfigDir = path.join(arrayTempDir, "config");
    writeFile(
      path.join(arrayConfigDir, "_default", "config.toml"),
      ['baseURL = "https://example.com/"'].join("\n"),
    );
    writeFile(
      path.join(arrayConfigDir, "_default", "params.toml"),
      ["supportedLanguages = [broken"].join("\n"),
    );

    expect(() =>
      loadSiteConfig({ env: "development", configDir: arrayConfigDir }),
    ).toThrow(/Failed to parse TOML config:/);

    const tableTempDir = makeTemporaryDirectory();
    const tableConfigDir = path.join(tableTempDir, "config");
    writeFile(
      path.join(tableConfigDir, "_default", "config.toml"),
      ['baseURL = "https://example.com/"'].join("\n"),
    );
    writeFile(
      path.join(tableConfigDir, "_default", "params.toml"),
      ["title = { broken"].join("\n"),
    );

    expect(() =>
      loadSiteConfig({ env: "development", configDir: tableConfigDir }),
    ).toThrow(/Failed to parse TOML config:/);
  });
});
