import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import { resolveSiteProfile } from "../../../../src/lib/config/site-config-loader";
import {
  createConfigLoaderTestHarness,
  writeFile,
} from "./config-loader-test-harness";

const { cleanupTemporaryDirectories, loadSiteConfig, makeTemporaryDirectory } =
  createConfigLoaderTestHarness();

afterEach(() => {
  vi.unstubAllEnvs();
  cleanupTemporaryDirectories();
});

describe("resolveSiteProfile", () => {
  it.each([
    [undefined, "blog"],
    ["", "blog"],
    ["  ", "blog"],
    ["blog", "blog"],
    ["business", "business"],
    [" business ", "business"],
  ] as const)("maps %j to %s", (raw, expected) => {
    expect(resolveSiteProfile(raw)).toBe(expected);
  });

  it.each(["Business", "biz", "production"])(
    "rejects the unknown profile %s",
    (raw) => {
      expect(() => resolveSiteProfile(raw)).toThrow(/Invalid SITE_PROFILE/);
    },
  );

  it("reads SITE_PROFILE when no value is passed", () => {
    vi.stubEnv("SITE_PROFILE", "business");
    expect(resolveSiteProfile()).toBe("business");
  });
});

describe.each(["development", "production", "test"] as const)(
  "site profile layer in %s",
  (env) => {
    function configWithBusinessLayer() {
      const configDir = path.join(makeTemporaryDirectory(), "config");
      writeFile(
        path.join(configDir, "business", "config.toml"),
        'baseURL = "https://business.example/"\ntitle = "Business"',
      );
      writeFile(
        path.join(configDir, "business", "menus.toml"),
        '[[main]]\nidentifier = "inquiry"\nname = "Inquiry"\nurl = "/#inquiry"\nweight = 20',
      );
      return configDir;
    }

    it("ignores the business layer for the blog", () => {
      const configDir = configWithBusinessLayer();
      const config = loadSiteConfig({ env, site: "blog", configDir });
      expect(config.site).toBe("blog");
      expect(config.baseURL).toBe("https://example.com/");
      expect(config.title.default).toBe("Test Blog");
    });

    it("merges the business layer after the environment layer", () => {
      const configDir = configWithBusinessLayer();
      const layer = env === "production" ? "production" : "development";
      writeFile(
        path.join(configDir, layer, "config.toml"),
        [
          'baseURL = "https://env.example/"',
          env === "production" ? "buildDrafts = false" : "",
        ].join("\n"),
      );
      const config = loadSiteConfig({ env, site: "business", configDir });
      expect(config.site).toBe("business");
      // The environment's own origin (a local preview) wins over the site's.
      expect(config.baseURL).toBe("https://env.example/");
      expect(config.title.default).toBe("Business");
      expect(config.buildDrafts).toBe(env !== "production");
      expect(config.menus?.main?.map((item) => item.identifier)).toEqual([
        "inquiry",
      ]);
    });

    it("uses the business origin when the environment sets none", () => {
      const configDir = configWithBusinessLayer();
      const config = loadSiteConfig({ env, site: "business", configDir });
      expect(config.baseURL).toBe("https://business.example/");
    });

    it("builds the business site without a business folder", () => {
      const configDir = path.join(makeTemporaryDirectory(), "config");
      const config = loadSiteConfig({ env, site: "business", configDir });
      expect(config.site).toBe("business");
      expect(config.baseURL).toBe("https://example.com/");
    });

    it.each([
      ["config.toml", "buildDrafts = true", /config\.buildDrafts/],
      ["params.toml", 'env = "production"', /params\.env/],
    ])(
      "refuses a business %s that sets an environment key",
      (fileName, content, message) => {
        const configDir = configWithBusinessLayer();
        writeFile(path.join(configDir, "business", fileName), content);
        expect(() =>
          loadSiteConfig({ env, site: "business", configDir }),
        ).toThrow(message);
      },
    );
  },
);

// The business layer and its tests live in the business site's own repository.
describe("repository blog layer", () => {
  it.each(["development", "production"] as const)(
    "gives the %s blog build its origin and menus",
    (env) => {
      const blog = loadSiteConfig({ env, site: "blog" });
      if (env === "production")
        expect(blog.baseURL).toBe("https://buenhyden.github.io/");
      expect(blog.menus?.main?.map((item) => item.identifier)).not.toContain(
        "inquiry",
      );
      expect(blog.menus?.cross).toBeUndefined();
    },
  );
});
