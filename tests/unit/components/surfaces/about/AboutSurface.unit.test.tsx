import { AboutSurface } from "@/components/surfaces/about/AboutSurface";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

const baseProps = {
  isKo: false,
  title: "About Title",
  description: "About description",
  profile: {
    title: "Profile Title",
    subtitle: "Profile subtitle",
    imageUrl: "/profile.jpg",
    imageWidth: 120,
    imageHeight: 120,
  },
  profileSocials: {
    github: "https://github.com/example",
    linkedin: "https://linkedin.com/in/example",
    email: "me@example.com",
  },
  sectionLinks: [
    {
      href: "#projects",
      title: "Projects",
      description: "Selected work",
    },
    {
      href: "#skills",
      title: "Skills",
      description: "Capabilities",
    },
  ],
};

describe("AboutSurface", () => {
  it("keeps the introduction, directory and body when the profile is disabled", () => {
    const { container } = render(
      <AboutSurface
        {...baseProps}
        profile={undefined}
        showLandingBody
        landingHtml="<p>Visible body without profile</p>"
      />,
    );

    expect(screen.getByRole("heading", { name: "About Title" })).toBeVisible();
    expect(
      screen.getByRole("navigation", { name: "About sections" }),
    ).toBeVisible();
    expect(screen.getByText("Visible body without profile")).toBeVisible();
    expect(
      container.querySelector('[data-about-surface="profile-annotation"]'),
    ).toBeNull();
    expect(
      screen.queryByRole("navigation", { name: "Author contacts" }),
    ).toBeNull();
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.queryByText("Profile Title")).toBeNull();
  });

  it("lets the page introduction lead the profile annotation and section directory", () => {
    const { container } = render(
      <AboutSurface
        {...baseProps}
        showLandingBody={false}
        landingHtml={null}
      />,
    );

    const surface = container.querySelector('[data-surface="about"]');
    const introduction = container.querySelector(
      '[data-about-surface="page-introduction"]',
    );
    const profile = container.querySelector(
      '[data-about-surface="profile-annotation"]',
    );
    const directory = screen.getByRole("navigation", {
      name: "About sections",
    });

    expect(surface).toHaveClass("layout-index-column");
    expect(introduction).toContainElement(
      screen.getByRole("heading", { name: "About Title" }),
    );
    expect(introduction?.compareDocumentPosition(profile as Node) ?? 0).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(profile?.compareDocumentPosition(directory) ?? 0).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it("keeps the author directory concise without repeating section summaries", () => {
    render(
      <AboutSurface
        {...baseProps}
        showLandingBody={false}
        landingHtml={null}
      />,
    );

    const directory = screen.getByRole("navigation", {
      name: "About sections",
    });
    expect(
      within(directory).getByRole("link", { name: "Projects" }),
    ).toBeVisible();
    expect(
      within(directory).getByRole("link", { name: "Skills" }),
    ).toBeVisible();
    expect(within(directory).queryByText("Selected work")).toBeNull();
    expect(within(directory).queryByText("Capabilities")).toBeNull();
    expect(within(directory).queryByText("01")).toBeNull();
    expect(within(directory).queryByText("02")).toBeNull();
    expect(screen.queryByText("Author's note")).toBeNull();
  });

  it("renders the landing body before supplied sections", () => {
    const { container } = render(
      <AboutSurface
        {...baseProps}
        showLandingBody
        landingHtml="<p>Landing overview</p>"
        sections={[<section key="extra">Extra section</section>]}
      />,
    );

    expect(screen.getByRole("heading", { name: "About Title" })).toBeDefined();
    expect(screen.getByText("Landing overview")).toBeDefined();
    expect(screen.getByText("Extra section")).toBeDefined();
    expect(container.querySelector('[data-surface="about"]')).toHaveAttribute(
      "data-about-presentation",
      "annotation",
    );
    expect(screen.queryByText("Open")).toBeNull();
  });

  it("falls back to sections when landing body rendering is disabled", () => {
    render(
      <AboutSurface
        {...baseProps}
        isKo
        description={undefined}
        showLandingBody={false}
        landingHtml="<p>Hidden landing overview</p>"
        sections={[<section key="only">Only section</section>]}
      />,
    );

    expect(screen.getByText("Only section")).toBeDefined();
    expect(screen.queryByText("Hidden landing overview")).toBeNull();
    expect(screen.getByLabelText("소개 개요")).toBeDefined();
  });

  it("uses localized overview chrome when Korean landing body is shown", () => {
    render(
      <AboutSurface
        {...baseProps}
        isKo
        showLandingBody
        landingHtml="<p>한국어 소개</p>"
      />,
    );

    expect(screen.getByText("한국어 소개")).toBeDefined();
    expect(screen.getByLabelText("소개 개요")).toBeDefined();
  });

  it("renders a text recovery annotation when profile media is unavailable", () => {
    render(
      <AboutSurface
        {...baseProps}
        profile={{ ...baseProps.profile, imageUrl: undefined }}
        showLandingBody={false}
      />,
    );

    expect(
      screen.getByText("Workspace illustration unavailable"),
    ).toHaveAttribute("data-recovery-state", "missing-media");
  });

  it("turns a failed configured portrait into the same localized recovery state", async () => {
    render(
      <AboutSurface
        {...baseProps}
        isKo
        showLandingBody={false}
        landingHtml={null}
      />,
    );

    fireEvent.error(screen.getByRole("img", { name: "Profile Title" }));

    expect(
      await screen.findByRole("img", {
        name: "작업 공간 일러스트를 불러올 수 없습니다: Profile Title",
      }),
    ).toHaveAttribute("data-recovery-state", "missing-media");
  });

  it("keeps a minimal profile legible without optional contacts or modules", () => {
    render(
      <AboutSurface
        isKo
        title="간결한 소개"
        profile={{ title: "Minimal profile", imageUrl: "/profile.jpg" }}
        profileSocials={{}}
        sectionLinks={[]}
        showLandingBody={false}
      />,
    );

    expect(
      screen.getByRole("img", { name: "Minimal profile" }),
    ).toHaveAttribute("width", "192");
    expect(
      screen.queryByRole("navigation", { name: "저자 연락처" }),
    ).toBeNull();
    expect(screen.queryByRole("navigation", { name: "소개 섹션" })).toBeNull();
  });

  it("uses the configured portrait description as its accessible name", () => {
    render(
      <AboutSurface
        {...baseProps}
        profile={{
          ...baseProps.profile,
          imageTitle: "Portrait of the author at a desk",
        }}
        showLandingBody={false}
      />,
    );

    expect(
      screen.getByRole("img", { name: "Portrait of the author at a desk" }),
    ).toBeInTheDocument();
  });

  it("localizes missing media and allows a section link without a description", () => {
    render(
      <AboutSurface
        {...baseProps}
        isKo
        profile={{ title: "프로필" }}
        profileSocials={baseProps.profileSocials}
        sectionLinks={[
          {
            href: "#notes",
            title: "기록",
            description: "",
          },
        ]}
        showLandingBody={false}
      />,
    );

    expect(screen.getByText("작업 공간 일러스트 없음")).toHaveAttribute(
      "data-recovery-state",
      "missing-media",
    );
    expect(screen.getByRole("link", { name: /기록/ })).toBeInTheDocument();
  });
});
