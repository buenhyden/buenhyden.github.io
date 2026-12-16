import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { validateDraftRsc } from "../../../scripts/validate/export/export-rsc-drafts.mjs";

const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0))
    fs.rmSync(root, { recursive: true, force: true });
});
const draftSentence =
  "The amber telescope records a unique observation about the hidden green comet beyond our familiar moon.";
const sharedSentence =
  "The same public sentence is repeated across these different documents so it must never be treated as private.";
function fixture(profile = "production") {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "draft-rsc-"));
  roots.push(root);
  const contentRoot = path.join(root, "content"),
    exportDir = path.join(root, "out"),
    publicConfigRoot = path.join(root, "config");
  const write = (base: string, name: string, text: string) => {
    const file = path.join(base, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
  };
  write(
    contentRoot,
    "public/index.md",
    `---\ndraft: false\n---\n${sharedSentence}\n`,
  );
  write(
    contentRoot,
    "draft/index.md",
    `---\ndraft: true\n---\n${draftSentence}\n\n${sharedSentence}\n`,
  );
  write(
    publicConfigRoot,
    "_default/site.toml",
    `description = "${sharedSentence}"`,
  );
  write(exportDir, "index.txt", '0:{"children":"Public"}');
  const routeMap = {
    "/public/": { sourcePath: "public/index.md" },
    "/draft/": { sourcePath: "draft/index.md" },
  };
  const expectations = [
    { route: "/public/", selected: true },
    { route: "/draft/", selected: profile === "development" },
  ];
  return {
    contentRoot,
    exportDir,
    publicConfigRoot,
    routeMap,
    expectations,
    write,
    profile,
  };
}

describe("draft RSC content checks", () => {
  it("detects unique draft text in shared RSC including encoded content without logging it", async () => {
    const f = fixture();
    expect(await validateDraftRsc(f)).toMatchObject({
      excludedSources: 1,
      sourcesWithProbes: 1,
      holdSources: 0,
      rscFiles: 1,
      leaks: 0,
    });
    f.write(
      f.exportDir,
      "home/__next.page.txt",
      `0:{"children":"${draftSentence.replace("amber", "\\u0061mber")}"}`,
    );
    await expect(validateDraftRsc(f)).resolves.toMatchObject({
      leaks: 1,
      rscFiles: 2,
    });
    f.write(
      f.exportDir,
      "home/__next.page.txt",
      `0:{"children":"${draftSentence.replace("amber", "&#97;mber")}"}`,
    );
    expect((await validateDraftRsc(f)).leaks).toBe(1);
  });
  it("does not report shared public text or enforce draft suppression in development", async () => {
    const f = fixture("development");
    f.write(f.exportDir, "index.txt", draftSentence);
    expect(await validateDraftRsc(f)).toMatchObject({
      excludedSources: 0,
      sourcesWithProbes: 0,
      leaks: 0,
    });
  });
  it("counts excluded source without an independent probe as HOLD", async () => {
    const f = fixture();
    f.write(
      f.contentRoot,
      "draft/index.md",
      `---\ndraft: true\n---\n${sharedSentence}`,
    );
    expect(await validateDraftRsc(f)).toMatchObject({
      excludedSources: 1,
      sourcesWithProbes: 0,
      holdSources: 1,
      leaks: 0,
    });
  });
  it("does not classify a sentence also present in public configuration as private", async () => {
    const f = fixture();
    f.write(
      f.publicConfigRoot,
      "_default/site.toml",
      `description = "${draftSentence}"`,
    );
    f.write(f.exportDir, "index.txt", draftSentence);
    expect(await validateDraftRsc(f)).toMatchObject({
      excludedSources: 1,
      holdSources: 1,
      ambiguousSources: 1,
      leaks: 0,
    });
  });
  it("holds rather than silently exempting source text shared with a selected source", async () => {
    const f = fixture();
    f.write(
      f.contentRoot,
      "public/index.md",
      `---\ndraft: false\n---\n${draftSentence}`,
    );
    f.write(f.exportDir, "index.txt", draftSentence);
    expect(await validateDraftRsc(f)).toMatchObject({
      excludedSources: 1,
      holdSources: 1,
      ambiguousSources: 1,
      leaks: 0,
    });
  });
  it("holds when the draft probe is part of a longer selected paragraph", async () => {
    const f = fixture();
    f.write(
      f.contentRoot,
      "public/index.md",
      `---\ndraft: false\n---\nA public introduction precedes this example. ${draftSentence} The public explanation continues afterward.`,
    );
    f.write(f.exportDir, "index.txt", draftSentence);
    expect(await validateDraftRsc(f)).toMatchObject({
      holdSources: 1,
      ambiguousSources: 1,
      leaks: 0,
    });
  });
  it("does not exempt a draft because a development-only setting repeats it", async () => {
    const f = fixture();
    f.write(
      f.publicConfigRoot,
      "development/site.toml",
      `description = "${draftSentence}"`,
    );
    f.write(f.exportDir, "index.txt", draftSentence);
    expect(await validateDraftRsc(f)).toMatchObject({
      leaks: 1,
      ambiguousSources: 0,
    });
  });
  it("does not exempt text found only in a storage bucket", async () => {
    const f = fixture();
    f.write(
      f.contentRoot,
      "bucket/_index.md",
      `---\ndraft: false\n---\n${draftSentence}`,
    );
    f.routeMap["/public/"].sourcePath = "bucket/_index.md";
    Object.assign(f.expectations[0], { bucket: true });
    f.write(f.exportDir, "index.txt", draftSentence);
    expect(await validateDraftRsc(f)).toMatchObject({ leaks: 1 });
  });
  it("detects the same draft probe in an HTML inline Flight payload", async () => {
    const f = fixture();
    f.write(
      f.exportDir,
      "index.html",
      `<script>self.__next_f.push([1,${JSON.stringify(draftSentence)}])</script>`,
    );
    expect(await validateDraftRsc(f)).toMatchObject({ leaks: 1, htmlFiles: 1 });
  });
  it("fails closed on unsupported entries and cannot escape source root", async () => {
    const f = fixture();
    f.routeMap["/draft/"].sourcePath = "../escape.md";
    await expect(validateDraftRsc(f)).rejects.toThrow();
  });
  it("rejects malformed RSC bytes instead of silently dropping content", async () => {
    const f = fixture();
    fs.writeFileSync(path.join(f.exportDir, "index.txt"), Buffer.from([0xff]));
    await expect(validateDraftRsc(f)).rejects.toThrow();
  });
});
