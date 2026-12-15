"use client";

import Link from "next/link";
import { useLanguage } from "./LanguageContext";

/**
 * The colophon's one page link: About on the blog, the privacy notice on the
 * business site. Both follow the reader's language.
 */
export function FooterAboutLink({
  path = "/about/",
  labels = { ko: "소개", en: "About" },
}: {
  path?: string;
  labels?: { ko: string; en: string };
}) {
  const { language, defaultLanguage } = useLanguage();
  const href = language === defaultLanguage ? path : `/${language}${path}`;
  const label = language === "ko" ? labels.ko : labels.en;

  return (
    <Link
      href={href}
      prefetch={false}
      className="inline-flex min-h-11 items-center px-3 transition-colors hover:text-primary-strong focus-ring"
    >
      {label}
    </Link>
  );
}
