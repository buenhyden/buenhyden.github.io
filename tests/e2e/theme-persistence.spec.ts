import { expect, test, type Page } from "@playwright/test";

// The desktop header exposes the shared ThemeToggle: a light/system/dark
// radiogroup, shown from the lg breakpoint, matching the mobile menu. The Korean
// root page names the group "테마". A desktop viewport keeps both projects on it.
function themeButtons(page: Page) {
  const group = page.getByRole("radiogroup", { name: "테마" });
  return {
    light: group.getByRole("radio", { name: "라이트 테마" }),
    dark: group.getByRole("radio", { name: "다크 테마" }),
  };
}

test.describe("Theme Persistence", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
  });

  test("applies and persists the dark theme across reloads", async ({
    page,
  }) => {
    await page.goto("/");
    const { dark } = themeButtons(page);

    await dark.click();

    await expect(page.locator("html")).toHaveClass(/dark/);
    await expect(dark).toHaveAttribute("aria-checked", "true");
    expect(await page.evaluate(() => localStorage.getItem("theme"))).toBe(
      "dark",
    );

    await page.reload();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await expect(themeButtons(page).dark).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  test("switches back to the light theme and persists it", async ({ page }) => {
    await page.goto("/");
    const { light, dark } = themeButtons(page);

    await dark.click();
    await expect(page.locator("html")).toHaveClass(/dark/);

    await light.click();
    await expect(page.locator("html")).not.toHaveClass(/dark/);
    await expect(light).toHaveAttribute("aria-checked", "true");
    expect(await page.evaluate(() => localStorage.getItem("theme"))).toBe(
      "light",
    );

    await page.reload();
    await expect(page.locator("html")).not.toHaveClass(/dark/);
  });
});
