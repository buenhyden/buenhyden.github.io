import { Breadcrumb } from "@/components/layout/Breadcrumb";
import {
  AboutMeProjects,
  type AboutProject,
} from "@/components/features/about/AboutMeProjects";
import type { AboutSurfaceCopy } from "@/lib/content/about";
import type { LanguageCode } from "@/lib/config/site-config";
import Link from "next/link";
import { SectionEyebrow } from "@/components/system/primitives/SectionEyebrow";
import { registerForFamily } from "@/lib/design/surface-register";
import { serializeJsonLd } from "@/lib/json-ld";

export function AboutProjectsIndexSurface({
  structuredData,
  language,
  title,
  description,
  projects,
  copy,
  landingBody,
  showProjectRows = true,
}: {
  structuredData?: Record<string, unknown>;
  language: LanguageCode;
  title: string;
  description?: string;
  projects: AboutProject[];
  copy: AboutSurfaceCopy;
  landingBody?: { html: string; sourceLocale: LanguageCode } | null;
  /** False when the authored manuscript already links every selected project. */
  showProjectRows?: boolean;
}) {
  const isKo = language === "ko";
  const prefix = isKo ? "" : `/${language}`;

  return (
    <section
      className="layout-reading-column min-w-0 space-y-9"
      data-surface="about-projects"
      data-layout-family="about-project-index"
      data-surface-register={registerForFamily("about-project-index")}
      data-about-projects-index=""
      lang={language}
    >
      {structuredData ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
        />
      ) : null}
      <Breadcrumb
        items={[
          { label: isKo ? "소개" : "About", href: `${prefix}/about/` },
          {
            label: title,
            href: `${prefix}/about/projects/`,
            active: true,
          },
        ]}
      />
      <header className="space-y-4 border-b border-border/75 pb-8">
        <SectionEyebrow>
          {isKo ? "선별한 작업" : "Selected work"}
        </SectionEyebrow>
        <h1
          id="about-projects-index-title"
          className="type-page-title text-foreground"
        >
          {title}
        </h1>
        {description ? (
          <p className="type-page-deck text-foreground/72">{description}</p>
        ) : null}
        <Link
          href={`${prefix}/about/`}
          className="inline-flex min-h-11 items-center text-sm font-semibold text-primary-strong underline underline-offset-4 focus-ring"
        >
          {isKo ? "저자 소개로 돌아가기" : "Back to About"}
        </Link>
      </header>

      {landingBody ? (
        <div
          data-about-projects-landing-body
          lang={landingBody.sourceLocale}
          className="type-reader-prose notebook-prose prose prose-slate min-w-0 wrap-break-word text-panel-foreground prose-headings:text-foreground prose-p:text-foreground/82 prose-li:text-foreground/82 prose-a:text-primary-strong prose-strong:text-foreground/90 dark:prose-invert"
          dangerouslySetInnerHTML={{ __html: landingBody.html }}
        />
      ) : null}

      {/* When the authored manuscript already links every project, its list is
          the page's one index and the generated rows are not repeated. */}
      {showProjectRows ? (
        <AboutMeProjects
          projects={projects}
          copy={copy}
          title={title}
          description={description}
          showHeader={false}
          labelledBy="about-projects-index-title"
        />
      ) : null}
    </section>
  );
}
