import path from "node:path";
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

const repositoryRoot = process.cwd();
const eslint = new ESLint({
  cwd: repositoryRoot,
  overrideConfigFile: path.resolve(process.cwd(), "eslint.config.mjs"),
});
const fixturePath = path.resolve(
  process.cwd(),
  "src/components/EslintReactHooksFixture.tsx",
);

await eslint.lintText("", { filePath: fixturePath });

async function lintHookRules(source: string) {
  const [result] = await eslint.lintText(source, {
    filePath: fixturePath,
  });

  return result.messages.filter(({ ruleId }) =>
    ruleId?.startsWith("react-hooks/"),
  );
}

describe("React Hooks lint rules", () => {
  it("rejects a Hook called conditionally", async () => {
    const messages = await lintHookRules(`
      import { useState } from "react";

      export function ConditionalHook({ enabled }: { enabled: boolean }) {
        if (enabled) {
          useState(0);
        }

        return null;
      }
    `);

    expect(messages).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          ruleId: "react-hooks/rules-of-hooks",
          severity: 2,
        }),
      ]),
    );
  });

  it("rejects an effect with a missing dependency", async () => {
    const messages = await lintHookRules(`
      import { useEffect } from "react";

      export function MissingDependency({ value }: { value: string }) {
        useEffect(() => {
          console.log(value);
        }, []);

        return null;
      }
    `);

    expect(messages).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          ruleId: "react-hooks/exhaustive-deps",
          severity: 2,
        }),
      ]),
    );
  });

  it("accepts unconditional Hooks with complete dependencies", async () => {
    const messages = await lintHookRules(`
      import { useEffect, useState } from "react";

      export function ValidHooks({ value }: { value: string }) {
        const [count] = useState(0);

        useEffect(() => {
          console.log(value, count);
        }, [value, count]);

        return null;
      }
    `);

    expect(messages).toEqual([]);
  });
});
