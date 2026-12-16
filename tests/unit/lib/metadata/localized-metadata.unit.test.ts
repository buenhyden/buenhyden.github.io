import {
  buildLocalizedMetadata,
  buildSectionLandingMetadata,
} from "@/lib/metadata/localized-page-metadata";
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("localized page metadata", () => {
  it("names a default-language section landing with its Korean label", () => {
    const metadata = buildSectionLandingMetadata(
      {
        baseURL: "https://buenhyden.github.io/",
        attributes: {
          blog: {
            label: {
              default: "Essays & journal",
              ko: "에세이와 기록",
              en: "Essays & journal",
            },
            description: {
              default: "Essays.",
              ko: "천천히 읽을 에세이.",
              en: "Essays.",
            },
          },
        },
      },
      "blog",
      { title: "Fallback", description: "Fallback description." },
    );
    expect(metadata).toMatchObject({
      title: "에세이와 기록",
      description: "천천히 읽을 에세이.",
      alternates: { canonical: "/blog/" },
      openGraph: { title: "에세이와 기록", locale: "ko_KR" },
    });
  });
  it("titles a paginated Korean section list the way its pagination rail reads", () => {
    const metadata = buildSectionLandingMetadata(
      {
        baseURL: "https://buenhyden.github.io/",
        attributes: {
          posts: {
            label: {
              default: "Technical notes",
              ko: "기술 노트",
              en: "Technical notes",
            },
            description: { default: "Notes.", ko: "노트.", en: "Notes." },
          },
        },
      },
      "posts",
      { title: "Fallback", description: "Fallback description." },
      3,
    );
    expect(metadata).toMatchObject({
      title: "기술 노트 - 페이지 3",
      description: "노트.",
      alternates: { canonical: "/posts/page/3/" },
      openGraph: { url: "https://buenhyden.github.io/posts/page/3/" },
    });
  });
  it("falls back when the config has no label for the section", () => {
    expect(
      buildSectionLandingMetadata(
        { baseURL: "https://buenhyden.github.io/", attributes: {} },
        "til",
        { title: "TIL", description: "Short notes." },
      ),
    ).toMatchObject({ title: "TIL", description: "Short notes." });
  });
  it("owns the complete English website metadata instead of inheriting Korean defaults", () => {
    expect(
      buildLocalizedMetadata({
        language: "en",
        title: "Technical notes",
        description: "Engineering notes and durable references.",
        canonicalPath: "/en/posts/",
        baseUrl: "https://buenhyden.github.io/",
        type: "website",
      }),
    ).toMatchObject({
      title: "Technical notes",
      description: "Engineering notes and durable references.",
      alternates: { canonical: "/en/posts/" },
      openGraph: {
        type: "website",
        title: "Technical notes",
        description: "Engineering notes and durable references.",
        locale: "en_US",
        url: "https://buenhyden.github.io/en/posts/",
      },
      twitter: {
        card: "summary_large_image",
        title: "Technical notes",
        description: "Engineering notes and durable references.",
      },
    });
  });

  it("keeps Korean metadata symmetric with an absolute Open Graph URL", () => {
    expect(
      buildLocalizedMetadata({
        language: "ko",
        title: "기술 노트",
        description: "오래 남길 기술 기록",
        canonicalPath: "/posts/",
        baseUrl: "https://buenhyden.github.io/",
        type: "article",
        images: ["/og/posts.png"],
      }),
    ).toMatchObject({
      alternates: { canonical: "/posts/" },
      openGraph: {
        type: "article",
        locale: "ko_KR",
        url: "https://buenhyden.github.io/posts/",
        images: ["/og/posts.png"],
      },
      twitter: {
        images: ["/og/posts.png"],
      },
    });
  });

  it("requires localized index, search, taxonomy, series, and reader routes to use the shared builder", () => {
    const appRoot = path.resolve(process.cwd(), "src/app");
    const localizedCatchAll = fs.readFileSync(
      path.join(appRoot, "[lang]/[...slug]/page.tsx"),
      "utf8",
    );
    const localizedSearch = fs.readFileSync(
      path.join(appRoot, "[lang]/search/page.tsx"),
      "utf8",
    );

    expect(localizedCatchAll).toContain("buildLocalizedMetadata");
    expect(localizedSearch).toContain("buildLocalizedMetadata");
    const metadataBody = localizedCatchAll.slice(
      localizedCatchAll.indexOf("export async function generateMetadata"),
      localizedCatchAll.indexOf("export default async function"),
    );
    expect(metadataBody).toContain('section === "series"');
  });
});
