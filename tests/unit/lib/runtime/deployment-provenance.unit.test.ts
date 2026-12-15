import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import {
  HTML_SIGNATURE,
  resolveBuildIdentity,
} from "@/lib/runtime/build-identity";
import {
  buildManifest,
  normalizeExportedHtmlLanguages,
  resolveManifestIdentity,
} from "../../../../scripts/build/generate-build-manifest.mjs";
import { validateDeploymentProvenance } from "../../../../scripts/validate/export/validate-deployment-provenance.mjs";
import {
  REQUIRED_HTML_FILES,
  validateHtmlSignature,
} from "../../../../scripts/validate/export/validate-html-signature.mjs";

const SOURCE_SHA = "a".repeat(40);
const OTHER_SHA = "b".repeat(40);
const tempDirectories: string[] = [];

const provenanceEnv = {
  BLOG_SOURCE_REPOSITORY: "buenhyden/blog-data",
  BLOG_SOURCE_REF_NAME: "main",
  BLOG_SOURCE_SHA: SOURCE_SHA,
  BLOG_SOURCE_EVENT: "push",
  BLOG_SOURCE_RUN_ID: "101",
  BLOG_SOURCE_RUN_ATTEMPT: "1",
  BLOG_BUILDER_REPOSITORY: "buenhyden/blog-data",
  BLOG_BUILDER_RUN_ID: "101",
  BLOG_BUILDER_RUN_ATTEMPT: "1",
  BLOG_HTML_SIGNATURE: "quiet-editorial-notebook:v1",
} as const;

function makeTempDirectory() {
  const directory = fs.mkdtempSync(
    path.join(
      fs.existsSync("/tmp") ? "/tmp" : process.cwd(),
      "deployment-provenance-",
    ),
  );
  tempDirectories.push(directory);
  return directory;
}

function writeHtml(
  outDir: string,
  relativePath: string,
  {
    language = relativePath.startsWith("en/") ? "en" : "ko",
    signature = HTML_SIGNATURE,
    sourceSha = SOURCE_SHA,
  }: {
    language?: string;
    signature?: string;
    sourceSha?: string;
  } = {},
) {
  const filePath = path.join(outDir, relativePath);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(
    filePath,
    [
      `<!doctype html><html lang="${language}"`,
      ` data-site-signature="${signature}"`,
      ` data-source-sha="${sourceSha}">`,
      `<head><meta name="blog-source-sha" content="${sourceSha}"></head>`,
      "<body><main>Fixture</main></body></html>",
    ].join(""),
    "utf8",
  );
}

afterEach(() => {
  for (const directory of tempDirectories.splice(0)) {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

describe("deployment provenance", () => {
  it("keeps export verification self-contained and fail-closed", () => {
    const packageJson = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), "package.json"), "utf8"),
    );
    const verifyExport = String(packageJson.scripts?.["verify:export"] ?? "");
    const requiredSteps = [
      "npm run validate:image-budget",
      "npm run validate:internal-links",
      "playwright test tests/e2e/request-smoke.spec.ts",
    ];

    let previousIndex = -1;
    for (const step of requiredSteps) {
      const currentIndex = verifyExport.indexOf(step);
      expect(
        currentIndex,
        `${step} must be present in verify:export`,
      ).toBeGreaterThan(previousIndex);
      previousIndex = currentIndex;
    }
    for (const sibling of [
      "npm run build:manifest",
      "npm run verify:provenance",
      "npm run verify:html-signature",
      "npm run test:browser",
    ]) {
      expect(verifyExport).not.toContain(sibling);
    }
  });

  it("resolves one fixed HTML identity from a full source SHA", () => {
    expect(HTML_SIGNATURE).toBe("quiet-editorial-notebook:v1");
    expect(resolveBuildIdentity(provenanceEnv, () => OTHER_SHA)).toEqual({
      sourceSha: SOURCE_SHA,
      htmlSignature: HTML_SIGNATURE,
    });
    expect(resolveBuildIdentity({}, () => OTHER_SHA)).toEqual({
      sourceSha: OTHER_SHA,
      htmlSignature: HTML_SIGNATURE,
    });
    expect(() =>
      resolveBuildIdentity(
        { ...provenanceEnv, BLOG_HTML_SIGNATURE: "other:v1" },
        () => OTHER_SHA,
      ),
    ).toThrow(/Unsupported HTML signature/);
  });

  it("builds schema version 1 and requires complete CI identity", () => {
    const identity = resolveManifestIdentity(provenanceEnv, () => ({
      sha: OTHER_SHA,
      refName: "ignored-local-ref",
    }));
    const manifest = buildManifest({
      appVersion: "0.2.2",
      builtAt: "2026-07-26T00:00:00.000Z",
      identity,
      nodeVersion: "v24.16.0",
    });

    expect(manifest).toEqual({
      schemaVersion: 1,
      appVersion: "0.2.2",
      builtAt: "2026-07-26T00:00:00.000Z",
      nodeVersion: "v24.16.0",
      source: {
        repository: "buenhyden/blog-data",
        refName: "main",
        sha: SOURCE_SHA,
        event: "push",
        runId: "101",
        runAttempt: "1",
      },
      builder: {
        repository: "buenhyden/blog-data",
        runId: "101",
        runAttempt: "1",
      },
      artifact: {
        name: "blog-web-main-aaaaaaa",
        htmlSignature: HTML_SIGNATURE,
      },
    });

    expect(() =>
      resolveManifestIdentity(
        { ...provenanceEnv, BLOG_SOURCE_RUN_ID: "" },
        () => ({ sha: OTHER_SHA, refName: "local" }),
      ),
    ).toThrow(/BLOG_SOURCE_RUN_ID/);
  });

  it("rejects missing and mismatched deployment identity", () => {
    const manifest = buildManifest({
      appVersion: "0.2.2",
      builtAt: "2026-07-26T00:00:00.000Z",
      identity: resolveManifestIdentity(provenanceEnv, () => ({
        sha: OTHER_SHA,
        refName: "ignored",
      })),
      nodeVersion: "v24.16.0",
    });

    expect(validateDeploymentProvenance(manifest, provenanceEnv)).toEqual([]);
    expect(
      validateDeploymentProvenance(manifest, {
        ...provenanceEnv,
        BLOG_SOURCE_RUN_ID: "",
      }),
    ).toContainEqual(
      expect.objectContaining({
        code: "ENV_MISSING",
        field: "BLOG_SOURCE_RUN_ID",
      }),
    );
    expect(
      validateDeploymentProvenance(
        {
          ...manifest,
          source: { ...manifest.source, sha: OTHER_SHA },
        },
        provenanceEnv,
      ),
    ).toContainEqual(expect.objectContaining({ code: "SOURCE_SHA_MISMATCH" }));
  });

  it("rejects non-positive or non-decimal CI run inputs", () => {
    for (const [field, value] of [
      ["BLOG_SOURCE_RUN_ID", "source-run"],
      ["BLOG_SOURCE_RUN_ATTEMPT", "0"],
      ["BLOG_BUILDER_RUN_ID", "-1"],
      ["BLOG_BUILDER_RUN_ATTEMPT", "attempt"],
    ] as const) {
      expect(() =>
        resolveManifestIdentity({ ...provenanceEnv, [field]: value }, () => ({
          sha: OTHER_SHA,
          refName: "ignored",
        })),
      ).toThrow(new RegExp(`${field}.*positive decimal`, "i"));
    }
  });

  it("rejects a matching manifest and environment with invalid CI run identity", () => {
    const manifest = buildManifest({
      appVersion: "0.2.2",
      builtAt: "2026-07-26T00:00:00.000Z",
      identity: {
        ...resolveManifestIdentity(provenanceEnv, () => ({
          sha: OTHER_SHA,
          refName: "ignored",
        })),
        sourceRunId: "source-run",
        sourceRunAttempt: "0",
        builderRunId: "-1",
        builderRunAttempt: "attempt",
      },
      nodeVersion: "v24.16.0",
    });
    const invalidEnv = {
      ...provenanceEnv,
      BLOG_SOURCE_RUN_ID: "source-run",
      BLOG_SOURCE_RUN_ATTEMPT: "0",
      BLOG_BUILDER_RUN_ID: "-1",
      BLOG_BUILDER_RUN_ATTEMPT: "attempt",
    };

    expect(validateDeploymentProvenance(manifest, invalidEnv)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "SOURCE_RUN_ID_INVALID",
          field: "source.runId",
        }),
        expect.objectContaining({
          code: "SOURCE_RUN_ATTEMPT_INVALID",
          field: "source.runAttempt",
        }),
        expect.objectContaining({
          code: "BUILDER_RUN_ID_INVALID",
          field: "builder.runId",
        }),
        expect.objectContaining({
          code: "BUILDER_RUN_ATTEMPT_INVALID",
          field: "builder.runAttempt",
        }),
      ]),
    );
  });

  it("normalizes localized raw HTML and validates every required document", () => {
    const outDir = makeTempDirectory();
    const manifest = buildManifest({
      appVersion: "0.2.2",
      builtAt: "2026-07-26T00:00:00.000Z",
      identity: resolveManifestIdentity(provenanceEnv, () => ({
        sha: OTHER_SHA,
        refName: "ignored",
      })),
      nodeVersion: "v24.16.0",
    });

    for (const relativePath of REQUIRED_HTML_FILES) {
      writeHtml(outDir, relativePath, {
        language: "ko",
      });
    }

    expect(
      normalizeExportedHtmlLanguages({
        outDir,
        defaultLanguage: "ko",
        supportedLanguages: ["ko", "en"],
      }),
    ).toBe(
      REQUIRED_HTML_FILES.filter((relativePath) =>
        relativePath.startsWith("en/"),
      ).length,
    );
    expect(
      fs.readFileSync(path.join(outDir, "en/index.html"), "utf8"),
    ).toContain('<html lang="en"');
    expect(validateHtmlSignature({ outDir, manifest })).toEqual([]);

    writeHtml(outDir, "en/index.html", { language: "ko" });
    writeHtml(outDir, "index.html");
    fs.writeFileSync(
      path.join(outDir, "index.html"),
      fs
        .readFileSync(path.join(outDir, "index.html"), "utf8")
        .replace(` data-site-signature="${HTML_SIGNATURE}"`, ""),
      "utf8",
    );

    const findings = validateHtmlSignature({ outDir, manifest });
    expect(findings).toContainEqual(
      expect.objectContaining({
        code: "HTML_SIGNATURE_MISSING",
        file: "index.html",
      }),
    );
    expect(findings).toContainEqual(
      expect.objectContaining({
        code: "HTML_LANG_MISMATCH",
        file: "en/index.html",
      }),
    );
  });
});
