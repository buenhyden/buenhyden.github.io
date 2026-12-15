import { SearchSurface, type SearchSurfaceProps } from "./SearchSurface";
import { buildPublicClassificationCatalogue } from "@/lib/content/classification-catalogue";
import { loadClassificationDictionary } from "../../../../scripts/lib/content/classification-dictionary.mjs";
import { loadSiteConfig } from "@/lib/config/site-config-loader";
import { normalizeSearchRuntimeConfig } from "@/lib/config/search-settings";
import { getLocalizedString } from "@/lib/config/localized";
import { buildWebPageJsonLd, serializeJsonLd } from "@/lib/json-ld";
import { Suspense } from "react";

/** The client receives registered public identities, never dictionary source data. */
export function SearchLanding(
  props: Omit<SearchSurfaceProps, "catalogue" | "runtimeConfig">,
) {
  const catalogue = buildPublicClassificationCatalogue(
    loadClassificationDictionary(),
  );
  const siteConfig = loadSiteConfig();
  const runtimeConfig = normalizeSearchRuntimeConfig(
    siteConfig.params.fuseOpts,
  );
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(
            buildWebPageJsonLd({
              title: getLocalizedString(props.pageText.heading, props.language),
              description: getLocalizedString(
                props.pageText.intro,
                props.language,
              ),
              baseUrl: siteConfig.baseURL,
              language: props.language,
              path: `${props.language === props.defaultLanguage ? "" : `/${props.language}`}/search/`,
            }),
          ),
        }}
      />
      <Suspense fallback={<section aria-busy="true" data-surface="search" />}>
        <SearchSurface
          {...props}
          catalogue={catalogue}
          runtimeConfig={runtimeConfig}
        />
      </Suspense>
    </>
  );
}
