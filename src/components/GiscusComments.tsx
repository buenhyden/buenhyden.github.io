"use client";

import React from "react";
import Giscus from "@giscus/react";
import { SurfacePanel, useDesignSystemTheme } from "@buenhyden/design-system";
import type { LocaleCode } from "@/lib/content-loader";
import type { GiscusConfig } from "@/lib/site-data";

export function GiscusComments({
  locale,
  label,
  config,
}: {
  locale: LocaleCode;
  label: string;
  config: GiscusConfig;
}) {
  const { theme } = useDesignSystemTheme();
  return (
    <SurfacePanel
      as="section"
      aria-label={label}
      data-ds-no-print="true"
      padding="lg"
      className="mt-12"
    >
      <Giscus
        repo={config.repo}
        repoId={config.repoId}
        category={config.category}
        categoryId={config.categoryId}
        mapping={config.mapping}
        reactionsEnabled="1"
        emitMetadata="0"
        inputPosition={config.inputPosition}
        theme={theme === "dark" ? "transparent_dark" : "light"}
        lang={locale}
        loading="lazy"
      />
    </SurfacePanel>
  );
}
