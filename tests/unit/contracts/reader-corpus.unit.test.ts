import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import matter from "gray-matter";
import { afterEach, describe, expect, it } from "vitest";
import { contentDigest } from "../../../scripts/build/run-content-profile.mjs";
import { REPO_ROOT } from "../../../scripts/lib/workspace/repository-layout.mjs";
import { prepareReaderFixtures } from "../../fixtures/reader-corpus.mjs";

const scratch: string[] = [];
afterEach(() => {
  for (const directory of scratch.splice(0))
    fs.rmSync(directory, { recursive: true });
});

describe("isolated reader browser corpus", () => {
  it("preserves canonical content and keeps every synthetic reader a source-free draft", () => {
    const parent = fs.mkdtempSync(
      path.join(os.tmpdir(), "reader-corpus-test-"),
    );
    scratch.push(parent);
    const before = contentDigest(REPO_ROOT);
    const fixture = prepareReaderFixtures({ parent });
    expect(contentDigest(REPO_ROOT)).toBe(before);
    for (const name of ["_index.md", "_index.en.md"]) {
      expect(fs.readFileSync(path.join(fixture.contentRoot, name))).toEqual(
        fs.readFileSync(path.join(REPO_ROOT, "content", name)),
      );
    }
    const copiedShells = ["pages", "collections"].flatMap((folder) =>
      fs
        .readdirSync(path.join(fixture.contentRoot, folder), {
          recursive: true,
        })
        .filter(
          (name): name is string =>
            typeof name === "string" && name.endsWith(".md"),
        )
        .map((name) => path.join(fixture.contentRoot, folder, name)),
    );
    for (const folder of ["pages", "collections"]) {
      for (const bundle of fs.readdirSync(
        path.join(fixture.contentRoot, folder),
      )) {
        expect(
          ["_index.md", "_index.en.md", "index.md", "index.en.md"].some(
            (name) =>
              fs.existsSync(
                path.join(fixture.contentRoot, folder, bundle, name),
              ),
          ),
        ).toBe(true);
      }
    }
    expect(copiedShells.length).toBeGreaterThan(0);
    for (const file of copiedShells)
      expect(matter(fs.readFileSync(file, "utf8")).data.draft).toBe(false);
    const documents = fs
      .readdirSync(path.join(fixture.contentRoot, "entries"), {
        recursive: true,
      })
      .filter(
        (name): name is string =>
          typeof name === "string" && name.endsWith(".md"),
      );
    expect(documents).toHaveLength(9);
    // The place fixtures each carry exactly one of the two place fields.
    const placeFields = (name: string) =>
      matter(
        fs.readFileSync(
          path.join(fixture.contentRoot, "entries", name),
          "utf8",
        ),
      ).data;
    for (const name of ["reader-place/index.md", "reader-place/index.en.md"]) {
      const data = placeFields(name);
      expect(data.location).toBe("Synthetic Harbor & Market #2");
      expect(data).not.toHaveProperty("geo");
      expect(data).not.toHaveProperty("location_public");
    }
    const coordinates = placeFields("reader-coordinates/index.md");
    expect(coordinates.geo).toEqual({
      latitude: 35.1796,
      longitude: 129.0756,
      zoom: 12,
    });
    expect(coordinates).not.toHaveProperty("location");
    const technicalBundle = path.join(
      fixture.contentRoot,
      "entries/reader-technical",
    );
    const technicalBody = fs.readFileSync(
      path.join(technicalBundle, "index.md"),
      "utf8",
    );
    expect(technicalBody).toContain("| Stage | Result |");
    expect(technicalBody).toContain("```mermaid");
    expect(technicalBody).toContain("![Synthetic reader image](fixture.png)");
    expect(fs.readFileSync(path.join(technicalBundle, "fixture.png"))).toEqual(
      fs.readFileSync(
        path.join(REPO_ROOT, "images/thumbnails/global/default.png"),
      ),
    );
    for (const name of documents) {
      const raw = fs.readFileSync(
        path.join(fixture.contentRoot, "entries", name),
        "utf8",
      );
      const document = matter(raw);
      expect(document.data.draft).toBe(true);
      expect(document.data.title).toMatch(/^Reader fixture:/);
      expect(document.data).not.toHaveProperty("is_example");
      expect(document.data).not.toHaveProperty("zk_source");
      expect(document.data).not.toHaveProperty("zk_sources");
      expect(document.content).toContain("Synthetic test data.");
      expect(document.content).toContain("```ts");
      expect(document.content).not.toMatch(/^# /m);
      expect(raw).not.toContain("observed_sha256");
      expect(raw).not.toMatch(/(?:00_System|20_ZK|_workspace)\//);
      expect(raw).not.toMatch(/[a-f0-9]{64}/);
    }
  });

  it("rejects a redirected scratch destination without writing to its target", () => {
    const parent = fs.mkdtempSync(
      path.join(os.tmpdir(), "reader-corpus-link-test-"),
    );
    scratch.push(parent);
    const target = path.join(parent, "outside");
    const link = path.join(parent, "redirect");
    fs.mkdirSync(target);
    fs.symlinkSync(
      target,
      link,
      process.platform === "win32" ? "junction" : "dir",
    );
    expect(() =>
      prepareReaderFixtures({ parent: path.join(link, "new-folder") }),
    ).toThrow("redirected");
    expect(fs.readdirSync(target)).toEqual([]);
  });

  it("rejects canonical content as a scratch destination before writing", () => {
    const before = contentDigest(REPO_ROOT);
    expect(() =>
      prepareReaderFixtures({ parent: path.join(REPO_ROOT, "content") }),
    ).toThrow("cannot write inside canonical content");
    expect(contentDigest(REPO_ROOT)).toBe(before);
  });
});
