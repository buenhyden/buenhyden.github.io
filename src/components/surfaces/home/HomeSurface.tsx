import {
  EditorialHeader,
  ReadingPathRail,
} from "@/components/surfaces/home/EditorialHeader";
import {
  FeaturedEssay,
  type EditorNote,
} from "@/components/surfaces/home/FeaturedEssay";
import { NowSidebar } from "@/components/surfaces/home/NowSidebar";
import type { LanguageCode, SiteConfig } from "@/lib/config/site-config";
import type { ResolvedThumbnail } from "@/lib/content/resolve-thumbnail";
import type { NowEntry } from "@/lib/content/scoped-taxonomy";
import type { Post } from "@/lib/posts";
import { registerForFamily } from "@/lib/design/surface-register";

/**
 * Editorial cover:
 * - a non-chronological reading-path index
 * - one selected cover story
 * - a restrained ledger of records worth keeping
 *
 * Global taxonomy stays out of this surface. Categories, tags, and series are
 * discovery tools within technical contexts, not the site's identity.
 */
export function HomeSurface({
  siteConfig,
  currentLang,
  featuredPost,
  featuredThumbnail,
  nowEntries,
  landingBody,
  editorNote,
}: {
  siteConfig: SiteConfig;
  currentLang: LanguageCode;
  featuredPost: Post | null;
  featuredThumbnail: ResolvedThumbnail | null;
  nowEntries: NowEntry[];
  landingBody?: { html: string; sourceLocale: LanguageCode } | null;
  editorNote: EditorNote;
}) {
  return (
    <div
      className="home-editorial-cover w-full"
      data-layout-family="editorial-cover"
      data-surface-register={registerForFamily("editorial-cover")}
      data-surface="home"
    >
      <section
        className="grid min-w-0 grid-cols-1 gap-y-6 sm:gap-y-8 xl:grid-cols-[minmax(12rem,0.75fr)_minmax(0,2fr)_minmax(13rem,0.9fr)] xl:gap-x-[clamp(2rem,4vw,4.5rem)]"
        aria-label={currentLang === "ko" ? "편집형 표지" : "Editorial cover"}
      >
        <EditorialHeader language={currentLang} />
        <FeaturedEssay
          post={featuredPost}
          language={currentLang}
          thumbnail={featuredThumbnail}
          editorNote={editorNote}
        />
        <ReadingPathRail siteConfig={siteConfig} language={currentLang} />
        <NowSidebar entries={nowEntries} language={currentLang} />
      </section>
      {landingBody ? (
        <div
          data-home-landing-body
          lang={landingBody.sourceLocale}
          className="type-reader-prose notebook-prose prose prose-slate mx-auto mt-12 min-w-0 wrap-break-word text-panel-foreground prose-headings:text-foreground prose-p:text-foreground/82 prose-li:text-foreground/82 prose-a:text-primary-strong prose-strong:text-foreground/90 dark:prose-invert"
          dangerouslySetInnerHTML={{ __html: landingBody.html }}
        />
      ) : null}
    </div>
  );
}
