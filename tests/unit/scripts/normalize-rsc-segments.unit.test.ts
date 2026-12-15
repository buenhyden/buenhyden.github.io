import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import fs, { type PathLike } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  applyRscSegmentNormalization,
  planRscSegmentNormalization,
} from "../../../scripts/build/normalize-rsc-segments.mjs";

const temporaryRoots: string[] = [];

function fixture() {
  const root = mkdtempSync(join(tmpdir(), "rsc-segments-"));
  temporaryRoots.push(root);
  const outDir = join(root, "out");
  mkdirSync(outDir);
  return { root, outDir };
}

function put(outDir: string, path: string, bytes: string | Buffer) {
  const destination = join(outDir, path);
  mkdirSync(dirname(destination), { recursive: true });
  writeFileSync(destination, bytes);
  return destination;
}

function paths(
  outDir: string,
  pairs: Array<{ source: string; target: string }>,
) {
  return pairs.map(({ source, target }) => [
    relative(outDir, source).replaceAll("\\", "/"),
    relative(outDir, target).replaceAll("\\", "/"),
  ]);
}

afterEach(() => {
  vi.restoreAllMocks();
  for (const root of temporaryRoots.splice(0)) {
    rmSync(root, { recursive: true, force: true });
  }
});

describe("RSC segment normalization", () => {
  it("flattens generated nested text names inside each owning route without changing bytes", () => {
    const { outDir } = fixture();
    const entries = [
      ["about/__next.about/__PAGE__.txt", "about/__next.about.__PAGE__.txt"],
      [
        "blog/2026/post/__next.blog/post/__PAGE__.txt",
        "blog/2026/post/__next.blog.post.__PAGE__.txt",
      ],
      [
        "ko/about/__next.about/__PAGE__.txt",
        "ko/about/__next.about.__PAGE__.txt",
      ],
      [
        "en/about/__next.about/__PAGE__.txt",
        "en/about/__next.about.__PAGE__.txt",
      ],
      [
        "(editorial)/[slug]/__next.article/__PAGE__.txt",
        "(editorial)/[slug]/__next.article.__PAGE__.txt",
      ],
    ] as const;
    const payloads = entries.map(([source], index) => {
      const bytes = Buffer.from([0, 255, index, 10, 13]);
      put(outDir, source, bytes);
      return bytes;
    });
    put(outDir, "about/__next.about.__OTHER__.txt", "already flat");
    put(outDir, "about/__next.notes/__PAGE__.json", "ordinary file");
    put(outDir, "about/index.html", "<html>route</html>");

    const plan = planRscSegmentNormalization(outDir);
    expect(
      paths(outDir, plan).sort(([left], [right]) => left.localeCompare(right)),
    ).toEqual(
      [...entries].sort(([left], [right]) => left.localeCompare(right)),
    );
    expect(applyRscSegmentNormalization(plan)).toEqual(plan);

    entries.forEach(([source, target], index) => {
      expect(existsSync(join(outDir, source))).toBe(false);
      expect(readFileSync(join(outDir, target))).toEqual(payloads[index]);
    });
    expect(
      readFileSync(join(outDir, "about/__next.about.__OTHER__.txt"), "utf8"),
    ).toBe("already flat");
    expect(
      readFileSync(join(outDir, "about/__next.notes/__PAGE__.json"), "utf8"),
    ).toBe("ordinary file");
    expect(readFileSync(join(outDir, "about/index.html"), "utf8")).toBe(
      "<html>route</html>",
    );
    expect(planRscSegmentNormalization(outDir)).toEqual([]);
  });

  it("rejects an existing flat target even when its payload is identical", () => {
    const { outDir } = fixture();
    const source = put(outDir, "about/__next.about/__PAGE__.txt", "same bytes");
    const target = put(outDir, "about/__next.about.__PAGE__.txt", "same bytes");
    const html = put(outDir, "about/index.html", "<html>untouched</html>");
    const manifest = put(outDir, "build-manifest.json", "old manifest");

    expect(() => planRscSegmentNormalization(outDir)).toThrow();
    expect(readFileSync(source, "utf8")).toBe("same bytes");
    expect(readFileSync(target, "utf8")).toBe("same bytes");
    expect(readFileSync(html, "utf8")).toBe("<html>untouched</html>");
    expect(readFileSync(manifest, "utf8")).toBe("old manifest");
  });

  it("rejects two nested sources that flatten to the same destination before any rename", () => {
    const { outDir } = fixture();
    const first = put(outDir, "about/__next.a/b.c.txt", "first");
    const second = put(outDir, "about/__next.a.b/c.txt", "second");

    expect(() => planRscSegmentNormalization(outDir)).toThrow();
    expect(readFileSync(first, "utf8")).toBe("first");
    expect(readFileSync(second, "utf8")).toBe("second");
    expect(existsSync(join(outDir, "about/__next.a.b.c.txt"))).toBe(false);
  });

  it("rejects a destination with the same Windows case-folded name", () => {
    const { outDir } = fixture();
    const source = put(outDir, "about/__next.about/__PAGE__.txt", "source");
    const target = put(outDir, "about/__NEXT.ABOUT.__page__.TXT", "target");

    expect(() => planRscSegmentNormalization(outDir)).toThrow();
    expect(readFileSync(source, "utf8")).toBe("source");
    expect(readFileSync(target, "utf8")).toBe("target");
  });

  it("rejects a directory occupying the flat target before changing any payload", () => {
    const { outDir } = fixture();
    const source = put(outDir, "about/__next.about/__PAGE__.txt", "source");
    const target = join(outDir, "about/__next.about.__PAGE__.txt");
    mkdirSync(target);

    expect(() => planRscSegmentNormalization(outDir)).toThrow();
    expect(readFileSync(source, "utf8")).toBe("source");
    expect(lstatSync(target).isDirectory()).toBe(true);
  });

  it("rejects a directory occupying a generated text source", () => {
    const { outDir } = fixture();
    const source = join(outDir, "about/__next.about/__PAGE__.txt");
    mkdirSync(source, { recursive: true });
    put(outDir, "about/index.html", "<html>untouched</html>");

    expect(() => planRscSegmentNormalization(outDir)).toThrow();
    expect(lstatSync(source).isDirectory()).toBe(true);
    expect(readFileSync(join(outDir, "about/index.html"), "utf8")).toBe(
      "<html>untouched</html>",
    );
  });

  it("rejects a symlinked ancestor of the export root", (context) => {
    const { root, outDir } = fixture();
    put(outDir, "about/__next.about/__PAGE__.txt", "source");
    const ancestor = join(root, "linked-ancestor");
    try {
      symlinkSync(root, ancestor, "junction");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "EPERM") {
        context.skip();
        return;
      }
      throw error;
    }

    expect(() => planRscSegmentNormalization(join(ancestor, "out"))).toThrow();
    expect(
      readFileSync(join(outDir, "about/__next.about/__PAGE__.txt"), "utf8"),
    ).toBe("source");
  });

  it("reports completed and remaining pairs when a later rename fails", () => {
    const { outDir } = fixture();
    const first = put(outDir, "about/__next.about/__PAGE__.txt", "first");
    const second = put(outDir, "en/about/__next.about/__PAGE__.txt", "second");
    const plan = planRscSegmentNormalization(outDir);
    expect(plan).toHaveLength(2);
    const original = fs.renameSync.bind(fs);
    let calls = 0;
    vi.spyOn(fs, "renameSync").mockImplementation(((
      from: PathLike,
      to: PathLike,
    ) => {
      calls += 1;
      if (calls === 2) throw new Error("synthetic second rename failure");
      return original(from, to);
    }) as typeof fs.renameSync);

    let observed: unknown;
    try {
      applyRscSegmentNormalization(plan);
    } catch (error) {
      observed = error;
    }
    expect(observed).toBeInstanceOf(Error);
    expect(`${String(observed)} ${JSON.stringify(observed)}`).toMatch(
      /completed/i,
    );
    expect(`${String(observed)} ${JSON.stringify(observed)}`).toMatch(
      /remaining/i,
    );
    expect(calls).toBe(2);
    expect([first, second].filter((path) => existsSync(path))).toHaveLength(1);
    expect(plan.filter(({ target }) => existsSync(target))).toHaveLength(1);
  });

  for (const position of ["root", "route", "source", "target"] as const) {
    it(`rejects a ${position} symlink without following it or changing the export`, (context) => {
      const { root, outDir } = fixture();
      const outside = join(root, "outside");
      mkdirSync(outside);
      put(outside, "__PAGE__.txt", "outside");
      put(outside, "__next.about/__PAGE__.txt", "outside route");
      const route = join(outDir, "about");
      const nested = join(route, "__next.about");
      const target = join(route, "__next.about.__PAGE__.txt");
      const linked =
        position === "root"
          ? join(root, "linked-out")
          : position === "route"
            ? route
            : position === "source"
              ? join(nested, "__PAGE__.txt")
              : target;
      if (position !== "root" && position !== "route") {
        put(outDir, "about/__next.about/__PAGE__.txt", "source");
        if (position === "source") rmSync(linked);
      }
      try {
        symlinkSync(
          position === "root"
            ? outDir
            : position === "route"
              ? outside
              : join(outside, "__PAGE__.txt"),
          linked,
          position === "root" || position === "route" ? "junction" : "file",
        );
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "EPERM") {
          context.skip();
          return;
        }
        throw error;
      }

      const inspected = position === "root" ? linked : outDir;
      expect(() => planRscSegmentNormalization(inspected)).toThrow();
      expect(readFileSync(join(outside, "__PAGE__.txt"), "utf8")).toBe(
        "outside",
      );
      if (position === "target") {
        expect(readFileSync(join(nested, "__PAGE__.txt"), "utf8")).toBe(
          "source",
        );
      }
    });
  }
});
