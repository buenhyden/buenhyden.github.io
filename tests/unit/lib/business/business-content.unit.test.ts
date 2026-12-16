import {
  businessSourcePath,
  readBusinessDocument,
} from "@/lib/business/business-content";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

const roots: string[] = [];

function contentRoot(files: Record<string, string>) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "business-content-"));
  roots.push(root);
  for (const [name, text] of Object.entries(files)) {
    const target = path.join(root, "business-content", name);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, text);
  }
  return root;
}

afterEach(() => {
  for (const root of roots.splice(0)) {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

const page = (draft: boolean) => `---
title: Cover
description: Cover description
date: "2026-12-14T09:00:00+09:00"
draft: ${draft}
---

Body text.
`;

describe("business content", () => {
  it("names one file per page and language", () => {
    expect(businessSourcePath("_index", "ko", "ko")).toBe(
      "business-content/_index.md",
    );
    expect(businessSourcePath("privacy", "en", "ko")).toBe(
      "business-content/privacy.en.md",
    );
  });

  it("reads a published page", () => {
    const root = contentRoot({ "_index.en.md": page(false) });
    const document = readBusinessDocument("_index", "en", "ko", root);
    expect(document).toMatchObject({
      title: "Cover",
      description: "Cover description",
      sourcePath: "business-content/_index.en.md",
    });
    expect(document?.body.trim()).toBe("Body text.");
  });

  it("returns nothing for a missing page", () => {
    const root = contentRoot({});
    expect(readBusinessDocument("privacy", "ko", "ko", root)).toBeUndefined();
  });
});
