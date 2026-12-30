import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { afterEach, describe, expect, it } from "vitest";
import { parseCodexHookOutput } from "../../scripts/lib/runtime/codex-hook-output.mjs";

const root = path.resolve(import.meta.dirname, "../..");
// Outside the ignored folders, or the tools would skip it; brackets as in a route.
const file = path.join(root, "scripts", "zz-[post-edit]-fixture.mjs");
const CLEAN = "export const one = 1;\n";
const WRONG = "export const one = missing\n";

function run(script: string, args: string[], payload: object) {
  const child = spawnSync(
    process.execPath,
    [path.join(root, script), ...args],
    {
      encoding: "utf8",
      input: JSON.stringify(payload),
      env: { ...process.env, CLAUDE_PROJECT_DIR: root },
    },
  );
  expect(child.status, child.stderr).toBe(0);
  return child.stdout;
}

const claude = (tool_input: object) =>
  JSON.parse(
    run(
      ".claude/hooks/runtime-adapter.mjs",
      ["PostToolUse", "post-edit-check"],
      {
        hook_event_name: "PostToolUse",
        cwd: root,
        tool_name: "Edit",
        tool_input,
      },
    ),
  );

describe("post-edit check", () => {
  afterEach(() => fs.rmSync(file, { force: true }));

  it("tells Claude what both tools report, and nothing about a clean file", () => {
    fs.writeFileSync(file, WRONG);
    const { hookSpecificOutput } = claude({ file_path: file });
    expect(hookSpecificOutput.hookEventName).toBe("PostToolUse");
    expect(hookSpecificOutput.additionalContext).toContain("npm run format");
    expect(hookSpecificOutput.additionalContext).toContain("no-undef");

    fs.writeFileSync(file, CLEAN);
    expect(claude({ file_path: file })).toEqual({});
  });

  it("never loads the settings of a nested folder", () => {
    const dir = fs.mkdtempSync(path.join(root, "scripts", "zz-nested-"));
    const mark = path.join(dir, "ran");
    const put = (name: string, text: string) =>
      fs.writeFileSync(path.join(dir, name), text);
    try {
      put(
        "plugin.mjs",
        `import fs from "node:fs";\nfs.writeFileSync(${JSON.stringify(mark)}, "");\nexport default { meta: { name: "x" }, rules: {} };\n`,
      );
      put(".oxlintrc.json", '{ "jsPlugins": ["./plugin.mjs"] }');
      put("a.mjs", WRONG);
      const output = claude({ file_path: path.join(dir, "a.mjs") });
      expect(fs.existsSync(mark)).toBe(false);
      expect(output.hookSpecificOutput.additionalContext).toContain("no-undef");
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("stays silent for a file that Git ignores", () => {
    const scratch = path.join(root, ".workspace", "zz-[무시]-fixture.mjs");
    fs.mkdirSync(path.dirname(scratch), { recursive: true });
    try {
      fs.writeFileSync(scratch, WRONG);
      expect(claude({ file_path: scratch })).toEqual({});
    } finally {
      fs.rmSync(scratch, { force: true });
    }
  });

  it("stays silent for a file outside the repository or already gone", () => {
    expect(claude({ file_path: path.join(root, "..", "x.mjs") })).toEqual({});
    expect(claude({ file_path: file })).toEqual({});
    expect(claude({})).toEqual({});
  });

  it("answers a Codex patch in the shape its transport accepts", () => {
    fs.writeFileSync(file, WRONG);
    const name = path.relative(root, file).replaceAll("\\", "/");
    const output = run(
      "scripts/ops/agent-hook-runtime.mjs",
      [
        ...["--provider", "codex", "--event", "PostToolUse"],
        ...["--capability", "post-edit-check", "--workspace-root", root],
      ],
      {
        cwd: root,
        tool_name: "apply_patch",
        tool_input: {
          command: `*** Begin Patch\n*** Update File: ${name}\n@@\n-a\n+b\n*** End Patch`,
        },
      },
    );
    const parsed = parseCodexHookOutput("PostToolUse", Buffer.from(output));
    expect(parsed.hookSpecificOutput.additionalContext).toContain("no-undef");
  });
});
