import { renderBusinessPage } from "@/lib/business/business-pages";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { published } = vi.hoisted(() => ({ published: new Set<string>() }));

vi.mock("@/lib/business/business-content", () => ({
  readBusinessDocument: (name: string) =>
    published.has(name)
      ? { title: name, body: "Body text.", sourceDir: "business" }
      : undefined,
}));
vi.mock("@/lib/config/site-config-loader", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/lib/config/site-config-loader")>();
  return {
    ...actual,
    loadSiteConfig: () => ({
      ...actual.loadSiteConfig(),
      engagement: {
        apiBase: "https://api.example.dev",
        turnstileSiteKey: "site-key",
      },
    }),
  };
});

describe("business cover inquiry form", () => {
  beforeEach(() => {
    published.clear();
  });

  it("stays hidden until the full privacy notice is published", async () => {
    render(await renderBusinessPage("_index", "ko"));
    expect(
      screen.queryByRole("region", { name: "문의 양식" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "메일 보내기" })).toBeVisible();
  });

  it("shows once the notice is published", async () => {
    published.add("privacy");
    render(await renderBusinessPage("_index", "ko"));
    expect(
      screen.getByRole("region", { name: "문의 양식" }),
    ).toBeInTheDocument();
  });
});
