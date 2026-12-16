import { RecoverySurface } from "@/components/surfaces/recovery/RecoverySurface";
import { getNotFoundRecoveryRoutes } from "@/app/not-found";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

describe("RecoverySurface", () => {
  it("renders localized recovery copy and route links", () => {
    render(
      <RecoverySurface
        language="en"
        state="not-found"
        title="Page not found"
        description="The page you requested is unavailable."
        routes={[
          { href: "/posts/", label: "Technical notes" },
          { href: "/blog/", label: "Essays & journal" },
          { href: "/til/", label: "TIL" },
        ]}
      >
        <p>Current writing</p>
      </RecoverySurface>,
    );

    expect(screen.getByTestId("recovery-surface")).toHaveAttribute(
      "data-surface",
      "recovery",
    );
    expect(
      screen.getByRole("heading", { name: "Page not found" }),
    ).toBeInTheDocument();
    expect(screen.getByText("404")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Technical notes" }),
    ).toHaveAttribute("href", "/posts/");
    expect(
      screen.getByRole("link", { name: "Essays & journal" }),
    ).toHaveAttribute("href", "/blog/");
    expect(screen.getByRole("link", { name: "TIL" })).toHaveAttribute(
      "href",
      "/til/",
    );
    expect(screen.getByText("Current writing")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Search all writing" }),
    ).toHaveAttribute("href", "/en/search/");

    const recovery = screen.getByTestId("recovery-surface");
    const routes = screen.getByRole("navigation", {
      name: "Ways to continue",
    });
    const currentWriting = screen.getByText("Current writing");
    expect(recovery).toHaveAttribute("data-recovery-presentation", "index");
    expect(
      routes.compareDocumentPosition(currentWriting) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("marks loading state as busy without shimmer or cards", () => {
    render(
      <RecoverySurface
        language="ko"
        state="loading"
        title="불러오는 중"
        description="복구 표면을 준비하고 있습니다."
        routes={[]}
      />,
    );

    const surface = screen.getByTestId("recovery-surface");
    expect(surface).toHaveAttribute("aria-busy", "true");
    expect(
      screen.getByRole("heading", { name: "불러오는 중" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/shimmer/i)).toBeNull();
    expect(screen.queryByText(/card/i)).toBeNull();
  });

  it("uses the default empty state and Korean search path", () => {
    render(
      <RecoverySurface
        language="ko"
        title="아직 기록이 없습니다"
        description="다른 읽기 경로를 살펴보세요."
        routes={[]}
      />,
    );

    expect(screen.getByTestId("recovery-surface")).toHaveAttribute(
      "data-recovery-state",
      "empty",
    );
    expect(screen.getByRole("link", { name: "전체 글 검색" })).toHaveAttribute(
      "href",
      "/search/",
    );
  });

  it("keeps Korean recovery headings on phrase boundaries at narrow widths", () => {
    render(
      <RecoverySurface
        language="ko"
        state="not-found"
        title="페이지를 찾을 수 없습니다"
        description="다른 읽기 경로를 살펴보세요."
        routes={[]}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "페이지를 찾을 수 없습니다" }),
    ).toHaveClass("break-keep");
  });

  it("keeps every English 404 reading path under the English locale", () => {
    const routes = getNotFoundRecoveryRoutes("en", "ko");

    render(
      <RecoverySurface
        language="en"
        state="not-found"
        title="Page not found"
        description="Choose another reading path."
        routes={routes}
      />,
    );

    expect(
      screen.getByRole("link", { name: "Search all writing" }),
    ).toHaveAttribute("href", "/en/search/");
    expect(
      screen.getByRole("link", { name: "Technical notes" }),
    ).toHaveAttribute("href", "/en/posts/");
    expect(
      screen.getByText("Structured explanations and references"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Essays & journal" }),
    ).toHaveAttribute("href", "/en/blog/");
    expect(screen.getByRole("link", { name: "TIL" })).toHaveAttribute(
      "href",
      "/en/til/",
    );
    expect(
      screen.getByText("Short notes arranged by date"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Home" }),
    ).not.toBeInTheDocument();
  });

  it("keeps expanded route copy in one readable mobile flow", () => {
    render(
      <RecoverySurface
        language="en"
        state="not-found"
        title="Page not found"
        description="Choose another reading path."
        routes={[
          {
            href: "/posts/",
            label: "Technical notes with a deliberately expanded translation",
            description:
              "Structured explanations, references, and decision trails across the complete technical notebook",
          },
        ]}
      />,
    );

    const link = screen.getByRole("link", {
      name: "Technical notes with a deliberately expanded translation",
    });
    expect(link).toHaveClass("flex-col", "items-start", "sm:flex-row");
    expect(link.firstElementChild).toHaveClass(
      "min-w-0",
      "[overflow-wrap:anywhere]",
    );
    expect(link.lastElementChild).toHaveClass(
      "min-w-0",
      "[overflow-wrap:anywhere]",
    );
  });

  it("leaves search out where the site has none", () => {
    render(
      <RecoverySurface
        language="en"
        state="not-found"
        title="Page not found"
        description="No page here."
        routes={[
          {
            href: "/en/",
            label: "Home",
            description: "What I do and how to ask",
          },
          { href: "/en/privacy/", label: "Privacy notice" },
          { href: "https://buenhyden.github.io/en/", label: "Blog" },
        ]}
        includeSearch={false}
      />,
    );

    expect(
      screen.queryByRole("link", { name: "Search all writing" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute(
      "href",
      "/en/",
    );
    expect(screen.getByRole("link", { name: "Blog" })).toHaveAttribute(
      "href",
      "https://buenhyden.github.io/en/",
    );
  });
});
