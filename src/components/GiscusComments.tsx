"use client";

import type { GiscusConfig, LanguageCode } from "@/lib/config/site-config";
import Giscus from "@giscus/react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

export default function GiscusComments({
  config,
  language,
}: {
  config: GiscusConfig;
  language: LanguageCode;
}) {
  const { theme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const giscusTheme =
    mounted && (resolvedTheme === "dark" || theme === "dark")
      ? "transparent_dark"
      : "light";

  return (
    <div
      id="giscus-container"
      className="mt-16 w-full max-w-none not-prose border-t border-border pt-10"
    >
      {mounted ? (
        <Giscus
          id="comments"
          repo={config.repo as `${string}/${string}`}
          repoId={config.repoID}
          category={config.category}
          categoryId={config.categoryID}
          mapping={
            config.mapping as
              "pathname" | "url" | "title" | "og:title" | "specific" | "number"
          }
          reactionsEnabled="1"
          emitMetadata="0"
          inputPosition={config.inputPosition ?? "bottom"}
          theme={giscusTheme}
          lang={language}
          loading="lazy"
        />
      ) : (
        <div className="h-40 w-full animate-pulse bg-muted/30 rounded-lg" />
      )}
    </div>
  );
}
