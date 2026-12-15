import {
  businessPageMetadata,
  renderBusinessPage,
} from "@/lib/business/business-pages";
import { loadSiteConfig } from "@/lib/config/site-config-loader";
import type { Metadata } from "next";

export function generateMetadata(): Metadata {
  return businessPageMetadata(
    "_index",
    loadSiteConfig().params.defaultLanguageCode,
  );
}

export default function BusinessCoverPage() {
  return renderBusinessPage(
    "_index",
    loadSiteConfig().params.defaultLanguageCode,
  );
}
