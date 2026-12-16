import { expect, test } from "../fixtures/local-static";
import { READER_ROUTES } from "../fixtures/reader-corpus.mjs";

test("synthetic tables, images and code windows retain reader styling", async ({
  page,
}) => {
  const response = await page.goto(READER_ROUTES.technical);
  expect(response?.status()).toBe(200);
  const cell = page.locator("article table th").first();
  await expect(cell).toBeVisible();
  expect(
    await cell.evaluate((element) =>
      parseFloat(getComputedStyle(element).paddingLeft),
    ),
  ).toBeGreaterThanOrEqual(12);
  const table = page.locator("article .table-wrapper").first();
  await expect(table).toBeVisible();
  expect(
    await table.evaluate((element) => getComputedStyle(element).overflowX),
  ).toMatch(/auto|scroll/);

  const image = page.getByRole("img", {
    name: "Synthetic reader image",
    exact: true,
  });
  await image.scrollIntoViewIfNeeded();
  await expect(image).toBeVisible();
  await expect
    .poll(() =>
      image.evaluate((element) => (element as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  expect(await image.getAttribute("src")).not.toContain("../");
  await expect(page.locator(".leaflet-container")).toHaveCount(0);

  await page.goto(READER_ROUTES.til);
  const article = page.locator('[data-surface="article"]').first();
  await expect(article).toBeVisible();
  expect((await article.boundingBox())?.width).toBeLessThanOrEqual(800);
  const code = page.locator(".code-block-wrapper").first();
  await expect(code).toBeVisible();
  expect(
    await code.evaluate((element) => {
      const styles = getComputedStyle(element);
      return [styles.backgroundColor, styles.borderColor, styles.color];
    }),
  ).toEqual(["rgb(24, 23, 21)", "rgb(51, 65, 85)", "rgb(250, 249, 245)"]);
});

test("synthetic Mermaid diagram rerenders for system theme changes", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.addInitScript(() => localStorage.setItem("theme", "system"));
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto(READER_ROUTES.technical);
  const graph = page.locator(".mermaid svg").first();
  await expect(graph).toBeVisible();
  await expect(graph).toHaveAttribute("id", /^mermaid-default-/);
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveClass(/(?:^|\s)dark(?:\s|$)/);
  await expect(graph).toBeVisible();
  await expect(graph).toHaveAttribute("id", /^mermaid-dark-/);
  await page.emulateMedia({ colorScheme: "light" });
  await expect(graph).toBeVisible();
  await expect(graph).toHaveAttribute("id", /^mermaid-default-/);
  expect(
    errors.filter((error) =>
      /Cannot read properties of null|firstChild|Parse error/i.test(error),
    ),
  ).toEqual([]);
});

for (const [name, prefix] of [
  ["plain diagram", ""],
  ["init directive", '%%{init: {"securityLevel":"loose"}}%%\n'],
  ["frontmatter config", "---\nconfig:\n  securityLevel: loose\n---\n"],
] as const) {
  test(`Mermaid rejects unsafe URLs and callbacks in ${name}`, async ({
    page,
  }) => {
    await page.goto(READER_ROUTES.technical);
    const graph = page.locator(".mermaid svg").first();
    await expect(graph).toBeVisible();
    const previousId = await graph.getAttribute("id");
    await page.evaluate((prefix) => {
      const probe = window as typeof window & {
        mermaidSecurityCallback: () => void;
        mermaidSecurityCalls: number;
      };
      probe.mermaidSecurityCalls = 0;
      probe.mermaidSecurityCallback = () => probe.mermaidSecurityCalls++;
      document.querySelector<HTMLElement>(".mermaid")!.dataset.mermaidSource =
        prefix +
        'flowchart LR\n  A[Unsafe URL] --> B[Callback]\n  click A "javascript:window.mermaidSecurityCalls++"\n  click B call mermaidSecurityCallback()';
      document.documentElement.classList.toggle("dark");
    }, prefix);
    await expect(graph).toBeVisible();
    await expect(graph).not.toHaveAttribute("id", previousId!);
    expect
      .soft(
        await graph
          .locator("a")
          .evaluateAll((links) =>
            links.flatMap((link) =>
              [
                link.getAttribute("href"),
                link.getAttribute("xlink:href"),
              ].filter((href) => href && /^\s*javascript:/i.test(href)),
            ),
          ),
      )
      .toEqual([]);
    await graph.locator(".node").filter({ hasText: "Callback" }).click();
    expect(
      await page.evaluate(
        () =>
          (window as typeof window & { mermaidSecurityCalls: number })
            .mermaidSecurityCalls,
      ),
    ).toBe(0);
    await expect(graph).toContainText("Unsafe URL");
    await expect(graph).toContainText("Callback");
  });
}
