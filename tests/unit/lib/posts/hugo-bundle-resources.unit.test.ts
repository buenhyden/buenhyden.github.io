import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { collectResources } from "../../../../src/lib/posts";

// Regression coverage for Hugo page-bundle resource collection. RouteNode
// isIndex/isBranch semantics (branch _index.md vs leaf index.md) are covered by
// tests/unit/lib/indexer/integration.unit.test.ts (GRM-03/GRM-05). This file locks
// the resource-exclusion rule so index documents never leak into bundle resources.
describe("collectResources (Hugo page bundle resources)", () => {
  let bundleDir: string;

  beforeEach(() => {
    bundleDir = fs.mkdtempSync(path.join(os.tmpdir(), "bundle-"));
  });
  afterEach(() => {
    fs.rmSync(bundleDir, { recursive: true, force: true });
  });

  function write(name: string, body = "---\ntitle: x\n---\nbody\n"): void {
    fs.writeFileSync(path.join(bundleDir, name), body);
  }

  it("excludes index.md, _index.md, and localized index variants from resources", () => {
    write("index.md");
    write("_index.md");
    write("index.en.md");
    write("_index.ko.md");
    write("figure.md", "figure body\n"); // a genuine bundle resource

    const resources = collectResources(bundleDir, "/posts/topic", true);

    expect(Object.keys(resources)).toEqual(["figure.md"]);
    expect(resources["index.md"]).toBeUndefined();
    expect(resources["_index.md"]).toBeUndefined();
    expect(resources["index.en.md"]).toBeUndefined();
    expect(resources["_index.ko.md"]).toBeUndefined();
  });

  it("includes frontmatter-less markdown and image resources of a leaf page bundle", () => {
    write("notes.md", "notes body\n");
    fs.writeFileSync(path.join(bundleDir, "diagram.png"), "PNGDATA");

    const resources = collectResources(bundleDir, "/posts/topic", true);

    expect(resources["notes.md"]?.type).toBe("content");
    expect(resources["diagram.png"]?.type).toBe("image");
    expect(resources["diagram.png"]?.url).toBe("/posts/topic/diagram.png");
  });

  it("never takes a markdown file with frontmatter: that is a post, not a resource", () => {
    write("sibling-post.md");

    expect(collectResources(bundleDir, "/posts/topic", true)).toEqual({});
  });

  it("takes no markdown for a flat page, whose directory holds sibling posts", () => {
    write("notes.md", "notes body\n");
    fs.writeFileSync(path.join(bundleDir, "diagram.png"), "PNGDATA");

    expect(
      Object.keys(collectResources(bundleDir, "/posts/topic", false)),
    ).toEqual(["diagram.png"]);
  });

  it("returns an empty map for a missing bundle directory", () => {
    expect(
      collectResources(path.join(bundleDir, "does-not-exist"), "/x", true),
    ).toEqual({});
  });
});
