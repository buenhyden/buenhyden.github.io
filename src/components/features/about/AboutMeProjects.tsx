import { AboutSectionHeader } from "@/components/features/about/AboutSectionHeader";
import { ResilientImage } from "@/components/system/primitives/ResilientImage";
import type { AboutSurfaceCopy } from "@/lib/content/about";
import type { ThumbnailOrigin } from "@/lib/content/thumbnail";
import { cn } from "@/lib/utils";
import Link from "next/link";

export interface AboutProject {
  title: string;
  summary: string;
  category: string;
  stack: string[];
  thumbnail?: string;
  thumbnailOrigin?: ThumbnailOrigin;
  links?: { code?: string; demo?: string };
  featured?: boolean;
  detailHref: string;
  externalLink?: string;
}

interface AboutMeProjectsProps {
  projects: AboutProject[];
  copy: AboutSurfaceCopy;
  title?: string;
  description?: string;
  showHeader?: boolean;
  labelledBy?: string;
}

interface EvidenceLink {
  href: string;
  label: string;
}

function normalizeCategory(category: string, fallback: string): string {
  const trimmed = category.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

function projectEvidenceLinks(
  project: AboutProject,
  copy: AboutSurfaceCopy,
): EvidenceLink[] {
  const candidates = [
    project.externalLink
      ? {
          href: project.externalLink,
          label: copy.projectExternalLabel,
        }
      : null,
    project.links?.code
      ? {
          href: project.links.code,
          label: "GitHub",
        }
      : null,
    project.links?.demo
      ? {
          href: project.links.demo,
          label: "Demo",
        }
      : null,
  ].filter((item): item is EvidenceLink => item !== null);

  return candidates.filter(
    (item, index) =>
      candidates.findIndex((candidate) => candidate.href === item.href) ===
      index,
  );
}

export function orderAboutProjects(projects: readonly AboutProject[]) {
  return [...projects].sort((left, right) => {
    const featuredDelta =
      Number(Boolean(right.featured)) - Number(Boolean(left.featured));
    if (featuredDelta !== 0) return featuredDelta;
    return left.title.localeCompare(right.title);
  });
}

/**
 * Selected work is publication evidence, not a portfolio gallery. The list is
 * intentionally text-first and server-renderable: title, summary, plain stack
 * text, and direct evidence links share one ruled reading flow.
 */
export function AboutMeProjects({
  projects,
  copy,
  title,
  description,
  showHeader = true,
  labelledBy,
}: AboutMeProjectsProps) {
  const orderedProjects = orderAboutProjects(projects);

  return (
    <section
      id="projects"
      className="space-y-7"
      aria-labelledby={showHeader ? "projects-heading" : labelledBy}
      aria-label={
        !showHeader && !labelledBy ? title || copy.projectsTitle : undefined
      }
      data-about-projects="bibliography"
    >
      {showHeader ? (
        <div id="projects-heading">
          <AboutSectionHeader
            title={title || copy.projectsTitle}
            description={description}
          />
        </div>
      ) : null}

      {orderedProjects.length === 0 ? (
        <p
          className="border-y border-border/70 py-6 text-sm leading-7 text-foreground/68"
          data-recovery-state="empty"
        >
          {copy.projectsEmpty}
        </p>
      ) : (
        <ol className="divide-y divide-border/70 border-y border-border/70">
          {orderedProjects.map((project, index) => {
            const evidenceLinks = projectEvidenceLinks(project, copy);
            const editorialThumbnail =
              project.thumbnail && project.thumbnailOrigin === "editorial"
                ? project.thumbnail
                : null;

            return (
              <li key={project.detailHref}>
                <article
                  className={cn(
                    "grid gap-4 py-6 sm:gap-6 md:py-8",
                    editorialThumbnail
                      ? "sm:grid-cols-[2.5rem_8rem_minmax(0,1fr)]"
                      : "sm:grid-cols-[2.5rem_minmax(0,1fr)]",
                  )}
                  data-about-project-row=""
                >
                  <p
                    aria-hidden="true"
                    className="font-mono text-xs tabular-nums text-muted-foreground"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </p>

                  {editorialThumbnail ? (
                    <div className="aspect-[3/2] w-full max-w-40 self-start overflow-hidden border border-border/70 bg-panel">
                      <ResilientImage
                        src={editorialThumbnail}
                        alt=""
                        width={240}
                        height={160}
                        sizes="(min-width: 640px) 128px, 160px"
                        className="h-full w-full object-cover"
                        fallbackLabel="Project image unavailable"
                        collapseOnError
                        data-thumbnail-origin="editorial"
                      />
                    </div>
                  ) : null}

                  <div className="min-w-0 space-y-3">
                    <p className="font-mono text-xs text-muted-foreground">
                      {normalizeCategory(
                        project.category,
                        copy.projectCategoryFallback,
                      )}
                    </p>
                    <h3 className="font-display text-xl font-semibold leading-snug text-foreground md:text-2xl">
                      <Link
                        href={project.detailHref}
                        className="inline-flex min-h-11 items-center [overflow-wrap:anywhere] transition-colors hover:text-primary focus-ring"
                      >
                        {project.title}
                      </Link>
                    </h3>

                    {project.summary ? (
                      <p className="max-w-[65ch] text-sm leading-7 text-foreground/70 [overflow-wrap:anywhere]">
                        {project.summary}
                      </p>
                    ) : null}

                    {project.stack.length > 0 ? (
                      <p className="font-mono text-xs leading-6 text-muted-foreground [overflow-wrap:anywhere]">
                        {project.stack.join(" · ")}
                      </p>
                    ) : null}

                    {evidenceLinks.length > 0 ? (
                      <ul
                        className="flex flex-wrap gap-x-5 gap-y-1"
                        aria-label={copy.projectLinksLabel.replace(
                          "{title}",
                          () => project.title,
                        )}
                      >
                        {evidenceLinks.map((link) => (
                          <li key={link.href}>
                            <a
                              href={link.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`${link.label}: ${project.title}`}
                              className="inline-flex min-h-11 items-center border-b border-border/80 text-xs text-foreground/68 transition-colors hover:border-primary hover:text-primary focus-ring"
                            >
                              {link.label}
                            </a>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </article>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
