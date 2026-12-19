"use client";

import React from "react";
import {
  ActionButton,
  OverlappingDeck,
  SubpageParallaxStage,
} from "@buenhyden/design-system";
import type { BlogDictionary } from "@/i18n/types";
import type {
  ImageManifest,
  ImageManifestEntry,
  LocaleCode,
} from "@/lib/content-loader";

function toVariant(entry?: ImageManifestEntry) {
  if (!entry) return undefined;
  return {
    src: entry.src,
    webpSrcSet: entry.webpSrcSet || undefined,
    avifSrcSet: entry.avifSrcSet || undefined,
    blurDataURL: entry.blurDataURL,
  };
}

export function NotFoundView({
  locale,
  dict,
  manifest,
}: {
  locale: LocaleCode;
  dict: BlogDictionary;
  manifest: ImageManifest;
}) {
  return (
    <div className="w-full">
      <SubpageParallaxStage
        kicker={dict.notFound.kicker}
        title={dict.notFound.title}
        description={dict.notFound.description}
        dayVariant={toVariant(manifest["21"])}
        nightVariant={toVariant(manifest["22"])}
        categoryTone="daily"
        lcpPriority
      />
      <OverlappingDeck>
        <div className="flex flex-wrap items-center gap-3 py-4">
          <ActionButton href={`/${locale}/`} variant="primary" size="md">
            {dict.notFound.backHome}
          </ActionButton>
          <ActionButton
            href={`/${locale}/archive/`}
            variant="secondary"
            size="md"
          >
            {dict.notFound.browseArchive}
          </ActionButton>
        </div>
      </OverlappingDeck>
    </div>
  );
}
