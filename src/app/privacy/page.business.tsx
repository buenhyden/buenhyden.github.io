import {
  businessPageMetadata,
  renderBusinessPage,
} from "@/lib/business/business-pages";
import { loadSiteConfig } from "@/lib/config/site-config-loader";
import type { Metadata } from "next";

export function generateMetadata(): Metadata {
  return businessPageMetadata(
    "privacy",
    loadSiteConfig().params.defaultLanguageCode,
  );
}

export default function BusinessPrivacyPage() {
  return renderBusinessPage(
    "privacy",
    loadSiteConfig().params.defaultLanguageCode,
  );
}
