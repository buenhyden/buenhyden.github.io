import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  evaluateHookPolicy,
  normalizeHookInput,
} from "../../scripts/lib/runtime/agent-hook-runtime.mjs";

const judge = (
  event: "PreToolUse" | "PermissionRequest",
  command: string | undefined,
  { tool = "PowerShell", role }: { tool?: string; role?: string } = {},
) => {
  const capability =
    event === "PreToolUse" ? "pre-edit-authority" : "permission-authority";
  const envelope = normalizeHookInput({
    provider: "claude",
    event,
    capability,
    payload: {
      tool_name: tool,
      tool_input: { command },
      cwd: process.cwd(),
      agent_type: role,
    },
  });
  return evaluateHookPolicy({
    capability,
    envelope,
    workspaceRoot: process.cwd(),
  }).outcome;
};

const BLOCKED = [
  "Remove-Item -Recurse -Force build",
  "ri build -r -fo",
  "git push --force origin feature/x",
  "git push origin main",
  "git reset --hard",
  "gh pr merge 1 --admin",
  "iex $payload",
  "g`it push origin main",
  "git push `\norigin main",
  '& ("g" + "it") push origin main',
  "git -C D:\\repo\\ push origin main",
  "if ($true) { git push origin main }",
  "iex @'\ngit push origin main\n'@",
  "pwsh -Command 'git -C D:\\repo\\ push origin main'",
  "Get-Content .\\.env",
  "Get-ChildItem env:",
  "$env:GITHUB_TOKEN",
];

const ALLOWED = [
  "git status",
  "Get-ChildItem -Recurse src",
  "Get-Content C:\\repo\\README.md",
  "Set-Location D:\\repo\\; git status",
  "git push -u origin feature/x",
  "$env:NODE_ENV = 'test'; npm run lint",
  "git log --oneline | Select-Object -First 5",
  "git commit -m @'\nfix: it's one word (still)\n'@",
  "Remove-Item notes.txt",
];

describe("Claude PowerShell tool", () => {
  it.each(["PreToolUse", "PermissionRequest"] as const)(
    "is judged by the shared command rules on %s",
    (event) => {
      expect(BLOCKED.filter((c) => judge(event, c) !== "deny")).toEqual([]);
      expect(ALLOWED.filter((c) => judge(event, c) !== "allow")).toEqual([]);
      expect(judge(event, undefined)).toBe("deny");
    },
  );

  it("refuses cmdlet writes from a Role whose write paths are declared", () => {
    const role = "requirements-author";
    expect(judge("PreToolUse", "Set-Content src\\a.ts x", { role })).toBe(
      "deny",
    );
    expect(judge("PreToolUse", "git status", { role })).toBe("allow");
  });

  it("is bound wherever Bash is bound", () => {
    const { hooks } = JSON.parse(
      readFileSync(".claude/settings.json", "utf8"),
    ) as { hooks: Record<string, { matcher?: string }[]> };
    const shell = Object.values(hooks)
      .flat()
      .map(({ matcher }) => matcher?.split("|") ?? [])
      .filter((tools) => tools.includes("Bash"));
    expect(shell).toHaveLength(2);
    expect(shell.every((tools) => tools.includes("PowerShell"))).toBe(true);
  });
});
