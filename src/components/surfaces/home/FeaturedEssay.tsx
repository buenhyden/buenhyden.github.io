import type { LanguageCode } from "@/lib/config/site-config";
import type { ResolvedThumbnail } from "@/lib/content/resolve-thumbnail";
import { getThumbnailPresentation } from "@/lib/content/thumbnail-presentation";
import type { Post } from "@/lib/posts";
import { formatContentDate } from "@/lib/date";
import { wikilinkPlainText } from "@/lib/markdown";
import Link from "next/link";
import { ContentThumbnail } from "@/components/system/primitives/ContentThumbnail";
import { SectionEyebrow } from "@/components/system/primitives/SectionEyebrow";

export type EditorNote = {
  title: string;
  description?: string;
  lang: LanguageCode;
};

function buildExcerpt(post: Post): string {
  const description =
    typeof post.meta.description === "string"
      ? post.meta.description.trim()
      : "";
  if (description) return description;
  const plain = wikilinkPlainText(post.content, post.lang)
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_`>#-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return plain.length > 220 ? `${plain.slice(0, 220)}…` : plain;
}

function sectionIdentity(section: string, language: LanguageCode) {
  const isKo = language === "ko";
  switch (section.toLowerCase()) {
    case "posts":
      return { kicker: isKo ? "기술 노트" : "Technical note" };
    case "til":
      return { kicker: isKo ? "오늘 배운 것" : "Today I learned" };
    case "blog":
    default:
      return { kicker: isKo ? "에세이와 기록" : "Essay & journal" };
  }
}

export function FeaturedEssay({
  post,
  language,
  thumbnail,
  editorNote,
}: {
  post: Post | null;
  language: LanguageCode;
  thumbnail: ResolvedThumbnail | null;
  /** The authored Home note (content/_index): the cover when no lead is selected. */
  editorNote: EditorNote;
}) {
  const isKo = language === "ko";

  if (!post) {
    // DESIGN Home: the cover title belongs to a selected lead only. Without one
    // the authored editor note takes the cover at page-title size; no
    // empty-state sentence is promoted to the headline.
    return (
      <article
        className="flex min-w-0 flex-col border-b border-border/80 py-8 sm:py-12 xl:col-start-2 xl:row-start-1"
        data-home-featured-essay
        data-home-editor-note-cover
        lang={editorNote.lang}
      >
        <SectionEyebrow as="span" className="text-signal-strong">
          {isKo ? "편집 노트" : "Editor’s note"}
        </SectionEyebrow>
        <h1 className="type-page-title mt-7 max-w-[18em] text-foreground">
          {editorNote.title}
        </h1>
        {editorNote.description ? (
          <p className="type-page-deck mt-6 max-w-[52ch] text-foreground/74">
            {editorNote.description}
          </p>
        ) : null}
      </article>
    );
  }

  const excerpt = buildExcerpt(post);
  const date = formatContentDate(post.meta.date, language);
  const identity = sectionIdentity(post.section, language);
  return (
    <article
      className="flex min-w-0 flex-col border-b border-border/80 py-8 sm:min-h-[24rem] sm:justify-center sm:py-12 lg:min-h-[26rem] lg:justify-start lg:pt-0 lg:pb-4 xl:col-start-2 xl:row-start-1"
      data-home-featured-essay
      lang={language}
    >
      <SectionEyebrow as="span" className="text-signal-strong">
        {identity.kicker}
      </SectionEyebrow>

      <h1
        className="home-cover-typeset type-cover-title mt-7 max-w-[13em] text-foreground lg:mt-9"
        data-home-cover-motion="typeset"
      >
        <Link
          href={post.urlPath}
          prefetch={false}
          className="transition-colors duration-200 hover:text-primary-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4 focus-visible:ring-offset-background"
        >
          {post.meta.title}
        </Link>
      </h1>

      {/*
       * Decorative, so it must not preload ahead of the cover text.
       * Guarded rather than left to the primitive's own null return: this is a
       * client component, so an unguarded call would serialise its boundary and
       * presentation config into every home payload to render nothing.
       */}
      {thumbnail ? (
        <ContentThumbnail
          thumbnail={thumbnail}
          presentation={getThumbnailPresentation("home-lead")}
          className="mt-7 lg:mt-9"
          data-home-featured-image=""
        />
      ) : null}

      {excerpt ? (
        <p className="type-page-deck mt-7 max-w-[54ch] text-foreground/74 lg:mt-12">
          {excerpt}
        </p>
      ) : null}

      {date ? (
        <time
          className="type-meta mt-8 block text-foreground/68"
          dateTime={date.dateTime}
        >
          {date.label}
        </time>
      ) : null}
    </article>
  );
}
