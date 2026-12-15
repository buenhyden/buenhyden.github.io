import ContactForm from "@/components/features/engagement/ContactForm";
import { AboutSurface } from "@/components/surfaces/about/AboutSurface";
import { getLocalizedString } from "@/lib/config/localized";
import type { LanguageCode, SiteConfig } from "@/lib/config/site-config";
import { loadSiteConfig } from "@/lib/config/site-config-loader";
import { buildWebPageJsonLd } from "@/lib/json-ld";
import { markdownToHtml } from "@/lib/markdown";
import type { Metadata } from "next";
import {
  type BusinessPageName,
  readBusinessDocument,
} from "./business-content";

const PAGE_PATHS: Record<BusinessPageName, string> = {
  _index: "/",
  privacy: "/privacy/",
};

const COPY = {
  ko: {
    privacyTitle: "개인정보 처리 안내",
    preparing: "준비 중입니다.",
    inquiryTitle: "문의",
    inquiryText: "일에 관한 문의는 메일로 받습니다.",
    mailLabel: "메일 보내기",
  },
  en: {
    privacyTitle: "Privacy notice",
    preparing: "Coming soon.",
    inquiryTitle: "Inquiry",
    inquiryText: "Send work inquiries by email.",
    mailLabel: "Send an email",
  },
} as const;

const PROSE_CLASS_NAME =
  "type-reader-prose notebook-prose prose prose-slate wrap-break-word text-panel-foreground prose-headings:text-foreground prose-p:text-foreground/82 prose-li:text-foreground/82 prose-a:text-primary prose-strong:text-foreground/90 dark:prose-invert";

/** The path of a business page in a language, `/en/privacy/` style. */
export function businessPagePath(
  name: BusinessPageName,
  lang: LanguageCode,
  defaultLanguage: LanguageCode,
) {
  const pagePath = PAGE_PATHS[name];
  return lang === defaultLanguage ? pagePath : `/${lang}${pagePath}`;
}

/** The mail address from `[[socialIcons]]`, which every business page offers. */
export function businessMailto(siteConfig: SiteConfig) {
  const email = siteConfig.params.socialIcons?.find(
    (icon) => icon.name === "email",
  )?.url;
  if (!email) return undefined;
  return email.startsWith("mailto:") ? email : `mailto:${email}`;
}

function pageHeading(
  name: BusinessPageName,
  lang: LanguageCode,
  siteConfig: SiteConfig,
  documentTitle?: string,
) {
  if (documentTitle) return documentTitle;
  return name === "privacy"
    ? COPY[lang].privacyTitle
    : getLocalizedString(siteConfig.title, lang);
}

function pageDescription(
  name: BusinessPageName,
  lang: LanguageCode,
  siteConfig: SiteConfig,
  documentDescription?: string,
) {
  if (documentDescription) return documentDescription;
  if (name === "privacy" || !siteConfig.description) return undefined;
  return getLocalizedString(siteConfig.description, lang);
}

export function businessPageMetadata(
  name: BusinessPageName,
  lang: LanguageCode,
): Metadata {
  const siteConfig = loadSiteConfig();
  const defaultLanguage = siteConfig.params.defaultLanguageCode;
  const document = readBusinessDocument(name, lang, defaultLanguage);
  const title = pageHeading(name, lang, siteConfig, document?.title);
  const description = pageDescription(
    name,
    lang,
    siteConfig,
    document?.description,
  );
  const canonical = businessPagePath(name, lang, defaultLanguage);
  return {
    title: name === "_index" ? { absolute: title } : title,
    description,
    alternates: {
      canonical,
      languages: Object.fromEntries(
        siteConfig.params.supportedLanguages.map((language) => [
          language,
          businessPagePath(name, language, defaultLanguage),
        ]),
      ),
    },
    openGraph: {
      type: "website",
      url: new URL(canonical, siteConfig.baseURL).toString(),
      title,
      description,
      locale: lang === "ko" ? "ko_KR" : "en_US",
    },
  };
}

/**
 * Renders a business page in the About reader composition. The cover ends with
 * the inquiry section, which links the author's mail address; it never depends
 * on the optional engagement API. When that API is configured, the cover also
 * carries the inquiry form, with the mail link kept as the way to decline it.
 */
export async function renderBusinessPage(
  name: BusinessPageName,
  lang: LanguageCode,
) {
  const siteConfig = loadSiteConfig();
  const defaultLanguage = siteConfig.params.defaultLanguageCode;
  const document = readBusinessDocument(name, lang, defaultLanguage);
  const isKo = lang === "ko";
  const title = pageHeading(name, lang, siteConfig, document?.title);
  const description = pageDescription(
    name,
    lang,
    siteConfig,
    document?.description,
  );
  const bodyHtml = document
    ? await markdownToHtml(
        document.body,
        businessPagePath(name, lang, defaultLanguage),
        document.sourceDir,
        lang,
      )
    : null;
  const mailto = businessMailto(siteConfig);
  const copy = COPY[lang];

  const sections = [
    bodyHtml ? (
      <section
        key="business-body"
        id={name === "_index" ? "offers" : undefined}
        data-family="about"
        data-family-variant="reading"
        data-family-label="Overview"
        className="scroll-mt-28 border-y border-border/75 py-8 md:py-10"
      >
        <div
          className={PROSE_CLASS_NAME}
          dangerouslySetInnerHTML={{ __html: bodyHtml }}
        />
      </section>
    ) : name === "_index" ? (
      // Unpublished cover text still leaves the header's "offers" anchor a
      // place to land.
      <section
        key="business-body"
        id="offers"
        data-family="about"
        data-family-variant="reading"
        data-family-label="Overview"
        className="scroll-mt-28 max-w-[65ch]"
      >
        <p className="text-base leading-8 text-foreground/72">
          {copy.preparing}
        </p>
      </section>
    ) : null,
    name === "_index" || !bodyHtml ? (
      <section
        key="business-inquiry"
        id={name === "_index" ? "inquiry" : undefined}
        data-family="about"
        data-family-variant="reading"
        data-family-label="Inquiry"
        data-business-inquiry=""
        className="scroll-mt-28 max-w-[65ch] space-y-3"
      >
        {name === "_index" ? (
          <h2 className="type-section-title text-foreground">
            {copy.inquiryTitle}
          </h2>
        ) : null}
        <p className="text-base leading-8 text-foreground/72">
          {copy.inquiryText}
        </p>
        {mailto ? (
          <a
            href={mailto}
            className="inline-flex min-h-11 items-center text-primary transition-colors hover:text-primary-strong focus-ring"
          >
            {copy.mailLabel}
          </a>
        ) : null}
      </section>
    ) : null,
    // The form asks for consent to the full notice, so it waits until that page
    // is published.
    name === "_index" &&
    siteConfig.engagement?.turnstileSiteKey &&
    readBusinessDocument("privacy", lang, defaultLanguage) ? (
      <ContactForm
        key="business-inquiry-form"
        config={siteConfig.engagement}
        language={lang}
        variant="inquiry"
        privacyHref={businessPagePath("privacy", lang, defaultLanguage)}
      />
    ) : null,
  ].filter((section) => section !== null);

  return (
    <AboutSurface
      structuredData={buildWebPageJsonLd({
        title,
        description,
        baseUrl: siteConfig.baseURL,
        path: businessPagePath(name, lang, defaultLanguage),
        language: lang,
      })}
      isKo={isKo}
      title={title}
      description={description}
      landingHtml={null}
      showLandingBody={false}
      profileSocials={{}}
      sectionLinks={[]}
      sections={sections}
    />
  );
}
