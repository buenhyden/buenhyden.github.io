import {
  businessPageMetadata,
  renderBusinessPage,
} from "@/lib/business/business-pages";
import {
  businessLanguageParams,
  businessRouteLanguage,
} from "@/lib/business/business-route-params";
import type { Metadata } from "next";

interface LocalizedBusinessPageProps {
  params: Promise<{ lang: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return businessLanguageParams();
}

export async function generateMetadata({
  params,
}: LocalizedBusinessPageProps): Promise<Metadata> {
  const { lang } = await params;
  return businessPageMetadata("privacy", businessRouteLanguage(lang));
}

export default async function LocalizedBusinessPrivacyPage({
  params,
}: LocalizedBusinessPageProps) {
  const { lang } = await params;
  return renderBusinessPage("privacy", businessRouteLanguage(lang));
}
