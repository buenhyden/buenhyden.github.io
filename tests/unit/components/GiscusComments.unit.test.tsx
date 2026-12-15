import GiscusComments from "@/components/GiscusComments";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next-themes", () => ({
  useTheme: () => ({ theme: "light", resolvedTheme: "light" }),
}));
vi.mock("@giscus/react", () => ({
  default: (props: { lang: string; mapping: string; repo: string }) => (
    <div
      data-testid="giscus"
      data-language={props.lang}
      data-mapping={props.mapping}
      data-repo={props.repo}
    />
  ),
}));

describe("comment widget locale", () => {
  it.each(["ko", "en"] as const)(
    "renders %s without changing thread identity",
    (language) => {
      render(
        <GiscusComments
          language={language}
          config={{
            repo: "owner/repo",
            repoID: "repo-id",
            category: "General",
            categoryID: "category-id",
            mapping: "pathname",
          }}
        />,
      );
      expect(screen.getByTestId("giscus")).toHaveAttribute(
        "data-language",
        language,
      );
      expect(screen.getByTestId("giscus")).toHaveAttribute(
        "data-mapping",
        "pathname",
      );
      expect(screen.getByTestId("giscus")).toHaveAttribute(
        "data-repo",
        "owner/repo",
      );
    },
  );
});
