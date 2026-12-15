import { LanguageProvider } from "@/components/layout/LanguageContext";
import { AboutProjectsIndexSurface } from "@/components/surfaces/about/AboutProjectsIndexSurface";
import { getAboutSurfaceCopy } from "@/lib/content/about";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

describe("AboutProjectsIndexSurface", () => {
  it.each([
    ["ko", "ko"],
    ["en", "en"],
    ["en", "ko"],
  ] as const)(
    "keeps all Projects prose and cards on the %s index with %s source language",
    (language, sourceLocale) => {
      const props = {
        language,
        title: "Projects",
        description: "Selected work.",
        projects: [
          {
            title: "Existing project",
            summary: "Existing card summary.",
            category: "Publishing",
            stack: ["Next.js"],
            detailHref: `/${language === "en" ? "en/" : ""}about/projects/existing/`,
          },
        ],
        copy: getAboutSurfaceCopy(language),
        landingBody: {
          sourceLocale,
          html: '<p>Authored Projects introduction.</p><h2 id="about-projects-index-title-1">Project context</h2><p>Professional and personal work are distinct.</p><p>Provenance and employment context remain visible.</p>',
        },
      };
      const host = document.createElement("main");
      host.innerHTML = renderToStaticMarkup(
        <LanguageProvider
          defaultLanguage={language}
          supportedLanguages={["ko", "en"]}
        >
          <AboutProjectsIndexSurface {...props} />
        </LanguageProvider>,
      );
      for (const paragraph of [
        "Authored Projects introduction.",
        "Professional and personal work are distinct.",
        "Provenance and employment context remain visible.",
      ])
        expect.soft(host.textContent).toContain(paragraph);
      expect
        .soft(
          host
            .querySelector("[data-about-projects-landing-body]")
            ?.getAttribute("lang"),
        )
        .toBe(sourceLocale);
      expect(host.querySelectorAll("h1")).toHaveLength(1);
      expect(host.querySelectorAll("#about-projects-index-title")).toHaveLength(
        1,
      );
      expect(host.textContent).toContain("Existing project");
      expect(host.textContent).toContain("Existing card summary.");
      expect(
        host.querySelector(`a[href="${props.projects[0].detailHref}"]`),
      ).not.toBeNull();
    },
  );

  it("renders a canonical projects index with one page heading", () => {
    const { container } = render(
      <LanguageProvider defaultLanguage="en" supportedLanguages={["en", "ko"]}>
        <AboutProjectsIndexSurface
          language="en"
          title="Projects"
          description="Selected work and implementation evidence."
          projects={[
            {
              title: "Project Alpha",
              summary: "A durable publishing workflow.",
              category: "Publishing",
              stack: ["Next.js"],
              detailHref: "/en/about/projects/project-alpha/",
            },
          ]}
          copy={getAboutSurfaceCopy("en")}
        />
      </LanguageProvider>,
    );

    expect(
      container.querySelector('[data-surface="about-projects"]'),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("heading", { name: "Projects", level: 1 }),
    ).toHaveLength(1);
    expect(screen.getAllByText("Projects")).toHaveLength(2);
  });

  it("uses the default-locale paths and copy without inventing a description", async () => {
    render(
      <LanguageProvider defaultLanguage="ko" supportedLanguages={["ko", "en"]}>
        <AboutProjectsIndexSurface
          language="ko"
          title="프로젝트"
          projects={[]}
          copy={getAboutSurfaceCopy("ko")}
        />
      </LanguageProvider>,
    );

    expect(screen.getByText("선별한 작업")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "저자 소개로 돌아가기" }),
    ).toHaveAttribute("href", "/about/");
    expect(
      await screen.findByRole("heading", { name: "프로젝트", level: 1 }),
    ).toBeInTheDocument();
  });

  it("shows one list when the manuscript already links every project", () => {
    const html = renderToStaticMarkup(
      <LanguageProvider defaultLanguage="ko" supportedLanguages={["ko", "en"]}>
        <AboutProjectsIndexSurface
          language="ko"
          title="프로젝트"
          projects={[
            {
              title: "Existing project",
              summary: "Existing card summary.",
              category: "Publishing",
              stack: ["Next.js"],
              detailHref: "/about/projects/existing/",
            },
          ]}
          copy={getAboutSurfaceCopy("ko")}
          landingBody={{
            sourceLocale: "ko",
            html: '<ul><li><a href="/about/projects/existing/">Existing project</a></li></ul>',
          }}
          showProjectRows={false}
        />
      </LanguageProvider>,
    );
    expect(html.match(/Existing project/g)).toHaveLength(1);
    expect(html).not.toContain("data-about-project-row");
  });
});
