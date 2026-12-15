"use client";

import type { EngagementConfig, LanguageCode } from "@/lib/config/site-config";
import {
  addCount,
  engagementSlug,
  getCount,
} from "@/lib/client/engagement-api";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const VIEWED_KEY = "engagement:viewed:";
const LIKED_KEY = "engagement:liked:";

// Reading the storage property itself throws when the browser blocks site
// data, so every access goes through these guards.
function storage(kind: "local" | "session"): Storage | undefined {
  try {
    return kind === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return undefined;
  }
}

function readFlag(storage: Storage | undefined, key: string): boolean {
  try {
    return storage?.getItem(key) === "1";
  } catch {
    return false;
  }
}

function writeFlag(storage: Storage | undefined, key: string): void {
  try {
    storage?.setItem(key, "1");
  } catch {
    // Private mode or a full quota only loses the repeat guard.
  }
}

/**
 * Page views and a like control for one article. Renders nothing until the
 * API answers, and nothing at all when it cannot, so the static reader is
 * unchanged without the backend.
 */
export default function PostEngagement({
  config,
  language,
}: {
  config: EngagementConfig;
  language: LanguageCode;
}) {
  // usePathname only re-runs the effect on client navigation. The counted
  // identity is the browser's own percent-encoded path, which matches the
  // sitemap the API checks against for non-ASCII slugs.
  const pathname = usePathname();
  const [slug, setSlug] = useState<string | null>(null);
  const [views, setViews] = useState<number | null>(null);
  const [likes, setLikes] = useState<number | null>(null);
  const [liked, setLiked] = useState(false);
  const [pending, setPending] = useState(false);
  const isKo = language === "ko";

  useEffect(() => {
    let active = true;
    const current = engagementSlug(window.location.pathname);
    const session = storage("session");
    const seen = readFlag(session, VIEWED_KEY + current);

    setSlug(current);
    setLiked(readFlag(storage("local"), LIKED_KEY + current));
    (seen
      ? getCount(config.apiBase, "views", current)
      : addCount(config.apiBase, "views", current)
    ).then((value) => {
      if (!active) return;
      if (value !== null && !seen) writeFlag(session, VIEWED_KEY + current);
      setViews(value);
    });
    getCount(config.apiBase, "likes", current).then((value) => {
      if (active) setLikes(value);
    });
    return () => {
      active = false;
    };
  }, [config.apiBase, pathname]);

  if (views === null && likes === null) return null;

  async function like() {
    if (liked || pending || !slug) return;
    setPending(true);
    const value = await addCount(config.apiBase, "likes", slug);
    setPending(false);
    if (value === null) return;
    writeFlag(storage("local"), LIKED_KEY + slug);
    setLiked(true);
    setLikes(value);
  }

  const locale = isKo ? "ko-KR" : "en-US";
  return (
    <div
      className="not-prose mt-16 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border pt-6 text-sm text-muted-foreground"
      data-testid="post-engagement"
    >
      {views !== null ? (
        <span>
          {isKo
            ? `조회 ${views.toLocaleString(locale)}`
            : `${views.toLocaleString(locale)} views`}
        </span>
      ) : null}
      {likes !== null ? (
        <button
          type="button"
          onClick={like}
          disabled={pending}
          aria-pressed={liked}
          className="hit-area-standard focus-ring inline-flex items-center gap-2 text-primary-strong underline-offset-4 hover:underline disabled:opacity-60 aria-pressed:text-foreground aria-pressed:no-underline"
        >
          <span>
            {liked
              ? isKo
                ? "좋아요를 눌렀습니다"
                : "Liked"
              : isKo
                ? "좋아요"
                : "Like"}
          </span>
          <span aria-hidden="true">·</span>
          <span>{likes.toLocaleString(locale)}</span>
        </button>
      ) : null}
    </div>
  );
}
