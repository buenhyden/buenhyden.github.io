import { ResilientImage } from "@/components/system/primitives/ResilientImage";
import Link from "next/link";
import type { ReactNode } from "react";
import { registerForFamily } from "@/lib/design/surface-register";
import { serializeJsonLd } from "@/lib/json-ld";

type SectionLink = {
  href: string;
  title: string;
  description: string;
};

interface AboutSurfaceProps {
  structuredData?: Record<string, unknown>;
  isKo: boolean;
  title: string;
  description?: string;
  landingHtml?: string | null;
  showLandingBody: boolean;
  profile?: {
    imageUrl?: string;
    title: string;
    imageTitle?: string;
    subtitle?: string;
    imageWidth?: number;
    imageHeight?: number;
  };
  profileSocials: {
    github?: string;
    linkedin?: string;
    email?: string;
  };
  sectionLinks: SectionLink[];
  sections?: ReactNode[];
}

export function AboutSurface({
  structuredData,
  isKo,
  title,
  description,
  landingHtml,
  showLandingBody,
  profile,
  profileSocials,
  sectionLinks,
  sections = [],
}: AboutSurfaceProps) {
  const contacts = [
    profileSocials.github
      ? { label: "GitHub", href: profileSocials.github, external: true }
      : null,
    profileSocials.linkedin
      ? { label: "LinkedIn", href: profileSocials.linkedin, external: true }
      : null,
    profileSocials.email
      ? {
          label: isKo ? "이메일" : "Email",
          href: `mailto:${profileSocials.email}`,
          external: false,
        }
      : null,
  ].filter(
    (contact): contact is { label: string; href: string; external: boolean } =>
      contact !== null,
  );

  const overview =
    showLandingBody && landingHtml ? (
      <section
        key="about-body"
        data-family="about"
        data-family-variant="reading"
        data-family-label="Overview"
        className="border-y border-border/75 py-8 md:py-10"
      >
        <div
          className="type-reader-prose notebook-prose prose prose-slate wrap-break-word text-panel-foreground prose-headings:text-foreground prose-p:text-foreground/82 prose-li:text-foreground/82 prose-a:text-primary prose-strong:text-foreground/90 dark:prose-invert"
          dangerouslySetInnerHTML={{ __html: landingHtml }}
        />
      </section>
    ) : null;

  return (
    <div
      className="layout-index-column space-y-12 md:space-y-16"
      data-surface="about"
      data-layout-family="author-context"
      data-surface-register={registerForFamily("author-context")}
      data-about-presentation="annotation"
      data-about-flow="editorial"
      lang={isKo ? "ko" : "en"}
    >
      {structuredData ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
        />
      ) : null}
      <section
        className="grid min-w-0 gap-y-10 border-b border-border/75 pb-12 md:pb-14 lg:grid-cols-[minmax(15rem,0.72fr)_minmax(0,1.55fr)] lg:gap-x-16 lg:gap-y-12"
        aria-label={isKo ? "소개 개요" : "About overview"}
        data-about-surface="profile-hero"
      >
        <header
          className="max-w-[65ch] space-y-3 lg:col-span-2"
          data-about-surface="page-introduction"
        >
          <h1 className="type-page-title max-w-[15ch] text-foreground">
            {title}
          </h1>
          {description ? (
            <p className="type-page-deck max-w-[58ch] text-foreground/72">
              {description}
            </p>
          ) : null}
        </header>

        {profile ? (
          <aside className="space-y-6" data-about-surface="profile-annotation">
            {profile.imageUrl ? (
              <div className="w-full max-w-48 overflow-hidden border border-border/75 bg-card p-1.5">
                <ResilientImage
                  src={profile.imageUrl}
                  alt={profile.imageTitle || profile.title}
                  fallbackLabel={
                    isKo
                      ? "작업 공간 일러스트를 불러올 수 없습니다"
                      : "Workspace illustration unavailable"
                  }
                  width={profile.imageWidth ?? 192}
                  height={profile.imageHeight ?? 192}
                  className="aspect-square h-auto w-full object-cover"
                  priority
                />
              </div>
            ) : (
              <p
                className="flex min-h-32 max-w-48 items-end border-y border-border/75 py-4 text-sm leading-6 text-muted-foreground"
                data-recovery-state="missing-media"
              >
                {isKo
                  ? "작업 공간 일러스트 없음"
                  : "Workspace illustration unavailable"}
              </p>
            )}

            <div className="space-y-2">
              <p className="type-entry-title text-foreground">
                {profile.title}
              </p>
              {profile.subtitle ? (
                <p className="max-w-[36ch] text-sm leading-7 text-foreground/68">
                  {profile.subtitle}
                </p>
              ) : null}
            </div>

            {contacts.length > 0 ? (
              <nav aria-label={isKo ? "저자 연락처" : "Author contacts"}>
                <ul className="divide-y divide-border/65 border-y border-border/65">
                  {contacts.map((contact) => (
                    <li key={contact.href}>
                      <a
                        href={contact.href}
                        target={contact.external ? "_blank" : undefined}
                        rel={
                          contact.external ? "noopener noreferrer" : undefined
                        }
                        className="flex min-h-11 items-center justify-between py-2 text-sm text-foreground/76 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                      >
                        <span>{contact.label}</span>
                        <span aria-hidden="true">↗</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            ) : null}
          </aside>
        ) : null}

        {sectionLinks.length > 0 ? (
          <nav
            aria-label={isKo ? "소개 섹션" : "About sections"}
            data-about-profile-links="modules"
          >
            <ul className="divide-y divide-border/70 border-y border-border/70">
              {sectionLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="flex min-h-14 items-center py-3 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                  >
                    <span className="type-entry-title min-w-0 text-foreground">
                      {item.title}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </section>

      {overview ? [overview, ...sections] : sections}
    </div>
  );
}
