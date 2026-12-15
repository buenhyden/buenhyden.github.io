import fs from "node:fs";
import path from "node:path";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";
import { expect, it } from "vitest";

it("emits the search result slot sizes from production sources", async () => {
  const from = path.resolve("src/app/globals.css");
  const source = fs.readFileSync(from, "utf8");
  // Restrict discovery to src: a class named only by this test must not make
  // its own assertion pass by being scanned as a Tailwind candidate.
  const input = source.replace(
    '@import "tailwindcss";',
    '@import "tailwindcss" source(none);\n@source "../";',
  );
  expect(input).not.toBe(source);
  const result = await postcss([tailwind()]).process(input, { from });
  const sizes: string[] = [];
  result.root.walkRules(".content-thumbnail-slot-search-result", (rule) => {
    rule.walkDecls("--content-thumbnail-size", (declaration) => {
      sizes.push(declaration.value);
    });
  });
  expect(sizes).toEqual(["72px", "96px"]);
});
