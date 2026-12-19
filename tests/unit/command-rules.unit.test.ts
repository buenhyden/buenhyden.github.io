import { describe, expect, it } from "vitest";
import { gitInvocationBlocked } from "../../scripts/lib/runtime/agent-hook-runtime/command-rules.mjs";
import {
  ShellEnvironment,
  lexShellCommand,
} from "../../scripts/lib/runtime/agent-hook-runtime/shell-lexer.mjs";

describe("command-rules.mjs protected branch push guard", () => {
  const isBlocked = (command: string) => {
    const tokens = lexShellCommand(command) ?? [];
    return gitInvocationBlocked(
      tokens,
      0,
      tokens.length,
      new ShellEnvironment(),
    );
  };

  it("blocks direct pushes to protected main and dev branches while allowing feature and hotfix branches", () => {
    expect(isBlocked("git push origin main")).toBe(true);
    expect(isBlocked("git push origin dev")).toBe(true);
    expect(isBlocked("git push origin HEAD:dev")).toBe(true);
    expect(isBlocked("git push --force origin feature/demo")).toBe(true);
    expect(isBlocked("git push -u origin feature/git-flow-ci-tiers")).toBe(
      false,
    );
    expect(isBlocked("git push origin hotfix/urgent-fix")).toBe(false);
  });
});
