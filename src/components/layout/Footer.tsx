import { AnalyticsRuntime } from "@/components/analytics/AnalyticsRuntime";
import { loadSiteConfig } from "@/lib/config/site-config-loader";
import {
  GithubIcon,
  LinkedinIcon,
} from "@/components/system/primitives/SocialIcons";
import { Mail } from "lucide-react";
import { Suspense } from "react";
import { Copyright } from "./Copyright";
import { FooterAboutLink } from "./FooterAboutLink";

export function Footer({
  measurementId,
  adsensePublisherId,
  adsEnabled,
}: {
  measurementId?: string;
  adsensePublisherId?: string;
  adsEnabled?: boolean;
}) {
  const siteConfig = loadSiteConfig();
  const socialIcons = siteConfig.params.socialIcons || [];
  const author = siteConfig.params.author;

  const github = socialIcons.find((i) => i.name === "github")?.url;
  const linkedin = socialIcons.find((i) => i.name === "linkedin")?.url;
  const email = socialIcons.find((i) => i.name === "email")?.url;

  return (
    <footer
      className="notebook-footer-rail safe-area-footer mt-auto w-full border-t border-border/80 bg-background py-7"
      data-site-colophon="editorial"
    >
      <div className="layout-safe-gutter mx-auto flex w-full max-w-(--layout-max-width) flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
        <div className="text-sm text-foreground/70">
          <Copyright author={author} />
        </div>

        <div className="flex w-full flex-col items-start gap-1 text-sm text-foreground/70 sm:w-auto sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-1">
            {siteConfig.site === "business" ? (
              <FooterAboutLink
                path="/privacy/"
                labels={{ ko: "개인정보 처리 안내", en: "Privacy notice" }}
              />
            ) : (
              <FooterAboutLink />
            )}
            {measurementId || (adsEnabled && adsensePublisherId) ? (
              <Suspense fallback={null}>
                <AnalyticsRuntime
                  measurementId={measurementId}
                  adsensePublisherId={adsensePublisherId}
                  adsEnabled={adsEnabled}
                />
              </Suspense>
            ) : null}
          </div>
          <div
            className="flex flex-nowrap items-center gap-1"
            data-footer-socials
          >
            {github && (
              <a
                href={github}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 min-w-11 items-center justify-center transition-colors hover:text-primary-strong focus-ring"
                aria-label="GitHub"
              >
                <GithubIcon className="h-[1.05rem] w-[1.05rem]" />
              </a>
            )}
            {linkedin && (
              <a
                href={linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 min-w-11 items-center justify-center transition-colors hover:text-primary-strong focus-ring"
                aria-label="LinkedIn"
              >
                <LinkedinIcon className="h-[1.05rem] w-[1.05rem]" />
              </a>
            )}
            {email && (
              <a
                href={email.startsWith("mailto:") ? email : `mailto:${email}`}
                className="inline-flex min-h-11 min-w-11 items-center justify-center transition-colors hover:text-primary-strong focus-ring"
                aria-label="Email"
              >
                <Mail className="h-[1.05rem] w-[1.05rem]" />
              </a>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
