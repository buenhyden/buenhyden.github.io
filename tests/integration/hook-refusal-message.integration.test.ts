import { spawnSync } from "node:child_process";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  classifyCommandPolicy,
  classifyExposurePolicy,
  classifyRemovalPolicy,
} from "../../scripts/lib/runtime/agent-hook-runtime/command-expansion.mjs";

const repoRoot = path.resolve(import.meta.dirname, "../..");

function runAdapter(args: string[], input: string) {
  const child = spawnSync(
    process.execPath,
    [path.join(repoRoot, ".claude/hooks/runtime-adapter.mjs"), ...args],
    {
      encoding: "utf8",
      input,
      env: { ...process.env, CLAUDE_PROJECT_DIR: repoRoot },
    },
  );
  return JSON.parse(child.stdout);
}

describe("hook refusal messages", () => {
  it("names the kind of shared rule that refused a command", () => {
    const push = classifyRemovalPolicy("git push origin main");
    const secret = classifyExposurePolicy("cat ~/.ssh/id_rsa");
    const unreadable = classifyRemovalPolicy("git status 'open");

    for (const decision of [push, secret, unreadable]) {
      expect(decision).toMatchObject({
        outcome: "deny",
        code: "COMMAND_BLOCKED",
      });
      expect(decision?.message).toMatch(
        /^Command is blocked by shared safety policy: /u,
      );
    }
    expect(push?.message).toContain("protected Git");
    expect(secret?.message).toContain("credential");
    expect(secret?.message).not.toContain("id_rsa");
    expect(unreadable?.message).toContain("could not be read");
    expect(classifyCommandPolicy("git push origin main").message).toBe(
      push?.message,
    );
    expect(classifyCommandPolicy("git status").outcome).toBe("allow");
  });

  it.each(["claude", "codex"])(
    "hands %s the policy message of a refused call",
    (provider) => {
      const refuse = (event: string, capability: string) => {
        const child = spawnSync(
          process.execPath,
          [
            path.join(repoRoot, "scripts/ops/agent-hook-runtime.mjs"),
            ...["--provider", provider, "--event", event],
            ...["--capability", capability, "--workspace-root", repoRoot],
          ],
          {
            encoding: "utf8",
            input: JSON.stringify({
              cwd: repoRoot,
              tool_name: "Bash",
              tool_input: { command: "git push origin main" },
            }),
          },
        );
        return JSON.parse(child.stdout || "{}").hookSpecificOutput;
      };

      expect(refuse("PreToolUse", "pre-edit-authority")).toMatchObject({
        permissionDecision: "deny",
        permissionDecisionReason: expect.stringContaining("protected Git"),
      });
      expect(refuse("PermissionRequest", "permission-authority")).toMatchObject(
        {
          decision: {
            behavior: "deny",
            message: expect.stringContaining("protected Git"),
          },
        },
      );
    },
  );

  it("shows the Claude adapter's failure code to the agent and still denies", () => {
    const output = runAdapter(
      ["PreToolUse", "pre-edit-authority"],
      JSON.stringify({ hook_event_name: "Stop" }),
    ).hookSpecificOutput;

    expect(output.permissionDecision).toBe("deny");
    expect(output.permissionDecisionReason).toContain(
      "CLAUDE_EVENT_CAPABILITY_MISMATCH",
    );
  });

  it("never echoes the refused input", () => {
    const output = runAdapter(
      ["PreToolUse", "pre-edit-authority"],
      "not json planted-value",
    ).hookSpecificOutput;

    expect(output.permissionDecision).toBe("deny");
    expect(output.permissionDecisionReason).toContain(
      "CLAUDE_STDIN_SINGLE_JSON_OBJECT",
    );
    expect(output.permissionDecisionReason).not.toContain("planted-value");
  });

  it("blocks shell exposure of secrets, keystores, and credentials symmetrically without false positives", () => {
    for (const cmd of [
      "cat secrets/api.txt",
      "cat config/secrets/token.txt",
      "cat private.key",
      "cat cert.pem",
      "cat store.p12",
      "cat cert.pfx",
      "cat gcp-credentials.json",
      "cat ./credentials",
    ]) {
      expect(classifyExposurePolicy(cmd)).toMatchObject({
        outcome: "deny",
        code: "COMMAND_BLOCKED",
      });
    }
    for (const safeCmd of [
      "git grep secrets",
      "cat credentials-guide.md",
      "git status",
    ]) {
      expect(classifyExposurePolicy(safeCmd)).toBeUndefined();
    }
  });

  it("blocks enumerable shell writes targeting forbidden agent surfaces for primary sessions while allowing normal globs and single-file rm cleanup", () => {
    for (const command of [
      'echo "# override" > GEMINI.md',
      "echo x > 'GEMINI.md::$DATA'",
      "echo x > .agent/*.md",
      "mkdir -p .agent/rules",
      "touch src/AGENTS.override.md",
    ]) {
      const output = runAdapter(
        ["PreToolUse", "pre-edit-authority"],
        JSON.stringify({
          hook_event_name: "PreToolUse",
          cwd: repoRoot,
          tool_name: "Bash",
          tool_input: { command },
        }),
      ).hookSpecificOutput;
      expect(output).toMatchObject({
        permissionDecision: "deny",
      });
    }

    for (const allowedCommand of [
      "rm -f .workspace/*.diff",
      "rm GEMINI.md",
      "sed -i 's/a/b/' src/*.ts",
      "mv .workspace/*.log .workspace/old/",
    ]) {
      const raw = spawnSync(
        process.execPath,
        [
          path.join(repoRoot, ".claude/hooks/runtime-adapter.mjs"),
          "PreToolUse",
          "pre-edit-authority",
        ],
        {
          encoding: "utf8",
          input: JSON.stringify({
            hook_event_name: "PreToolUse",
            cwd: repoRoot,
            tool_name: "Bash",
            tool_input: { command: allowedCommand },
          }),
          env: { ...process.env, CLAUDE_PROJECT_DIR: repoRoot },
        },
      );
      expect(raw.status).toBe(0);
      const parsed = raw.stdout.trim() ? JSON.parse(raw.stdout) : {};
      expect(parsed.hookSpecificOutput?.permissionDecision).not.toBe("deny");
    }
  });
});
