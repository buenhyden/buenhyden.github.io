import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { loadSiteConfig as loadRawSiteConfig } from "../../../../src/lib/config/site-config-loader";

export const DEFAULT_ATTRIBUTES_TOML = [
  "[designSystem.blog]",
  'label = { default = "Blog", ko = "블로그", en = "Blog" }',
  "",
  "[designSystem.posts]",
  'label = { default = "Technical notes", ko = "기술 노트", en = "Technical notes" }',
  "",
  "[designSystem.til]",
  'label = { default = "TIL", ko = "TIL", en = "TIL" }',
  "",
  "[designSystem.tags]",
  'label = { default = "Tags", ko = "태그", en = "Tags" }',
  "",
  "[designSystem.categories]",
  'label = { default = "Categories", ko = "카테고리", en = "Categories" }',
  "",
  "[designSystem.about]",
  'label = { default = "About", ko = "소개", en = "About" }',
].join("\n");

export function writeFile(filePath: string, content: string) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, "utf8");
}

function appendIfMissing(filePath: string, marker: string, content: string) {
  const existing = fs.existsSync(filePath)
    ? fs.readFileSync(filePath, "utf8")
    : "";
  if (existing.includes(marker)) return;
  writeFile(filePath, [existing.trimEnd(), content].filter(Boolean).join("\n"));
}

function ensureRequiredTestConfig(
  configDir: string,
  env?: "development" | "production" | "test",
) {
  const defaultDir = path.join(configDir, "_default");
  const configYaml = path.join(defaultDir, "config.yml");
  const configToml = path.join(defaultDir, "config.toml");

  if (fs.existsSync(configYaml)) {
    appendIfMissing(configYaml, "buildDrafts", "buildDrafts: true");
    appendIfMissing(configYaml, "title", 'title: "Test Blog"');
    appendIfMissing(
      configYaml,
      "description",
      'description: "Test description"',
    );
  } else {
    appendIfMissing(configToml, "baseURL", 'baseURL = "https://example.com/"');
    appendIfMissing(configToml, "paginate", "paginate = 10");
    appendIfMissing(configToml, "buildDrafts", "buildDrafts = true");
    appendIfMissing(configToml, "title", 'title = "Test Blog"');
    appendIfMissing(
      configToml,
      "description",
      'description = "Test description"',
    );
  }

  if (env === "production") {
    const productionYaml = path.join(configDir, "production", "config.yml");
    if (fs.existsSync(productionYaml)) {
      appendIfMissing(productionYaml, "buildDrafts", "buildDrafts: false");
    } else {
      appendIfMissing(
        path.join(configDir, "production", "config.toml"),
        "buildDrafts",
        "buildDrafts = false",
      );
    }
  }

  const attributesPath = path.join(defaultDir, "attributes.toml");
  if (!fs.existsSync(attributesPath)) {
    writeFile(attributesPath, DEFAULT_ATTRIBUTES_TOML);
  }
}

export function createConfigLoaderTestHarness() {
  const temporaryDirectories = new Set<string>();

  function makeTemporaryDirectory() {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), "blog-config-"));
    temporaryDirectories.add(directory);
    return directory;
  }

  function cleanupTemporaryDirectories() {
    try {
      for (const directory of temporaryDirectories) {
        fs.rmSync(directory, { recursive: true, force: true });
        if (fs.existsSync(directory)) {
          throw new Error(`${directory} must be removed after the test`);
        }
      }
    } finally {
      temporaryDirectories.clear();
    }
  }

  function loadSiteConfig(
    options: Parameters<typeof loadRawSiteConfig>[0] = {},
  ) {
    if (options.configDir) {
      ensureRequiredTestConfig(options.configDir, options.env);
    }
    return loadRawSiteConfig(options);
  }

  return {
    cleanupTemporaryDirectories,
    loadSiteConfig,
    makeTemporaryDirectory,
  };
}
