"use client";

import React from "react";
import Giscus from "@giscus/react";
import { useDesignSystemTheme } from "@buenhyden/design-system";
import type { LocaleCode } from "@/lib/content-loader";

export function GiscusComments({ locale }: { locale: LocaleCode }) {
  const { theme } = useDesignSystemTheme();
  return (
    <section
      aria-label={locale === "en" ? "Comments" : "댓글"}
      data-ds-no-print="true"
      className="mt-12 rounded-2xl border border-rim bg-canvas-subtle/40 p-5 sm:p-7"
    >
      <Giscus
        repo="buenhyden/buenhyden.github.io"
        repoId="R_kgDONsSnFQ"
        category="General"
        categoryId="DIC_kwDONsSnFc4CmK-R"
        mapping="pathname"
        reactionsEnabled="1"
        emitMetadata="0"
        inputPosition="bottom"
        theme={theme === "dark" ? "dark_dimmed" : "light"}
        lang={locale}
        loading="lazy"
      />
    </section>
  );
}
