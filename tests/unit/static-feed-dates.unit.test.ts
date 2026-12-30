import { afterEach, describe, expect, it } from "vitest";
import {
  buildRssXml,
  buildSitemapXml,
  toIsoDate,
  toRfc2822,
} from "../../scripts/content/generate-static-seo-and-search.mjs";

const originalTimeZone = process.env.TZ;

afterEach(() => {
  if (originalTimeZone === undefined) delete process.env.TZ;
  else process.env.TZ = originalTimeZone;
});

describe("Feed and sitemap dates", () => {
  it.each(["UTC", "Asia/Seoul", "America/New_York"])(
    "reads a date without a time zone as UTC on a computer in %s",
    (timeZone) => {
      process.env.TZ = timeZone;

      for (const date of [
        "2026-10-21",
        "2026-10-21 00:00:00",
        "2026-10-21T00:00:00",
        "2026-10-21T00:00:00.000",
      ]) {
        expect(toRfc2822(date)).toBe("Wed, 21 Oct 2026 00:00:00 GMT");
        expect(toIsoDate(date)).toBe("2026-10-21");
      }
      expect(toRfc2822("2026-10-23T09:00:00+09:00")).toBe(
        "Fri, 23 Oct 2026 00:00:00 GMT",
      );
    },
  );

  it.each([
    undefined,
    "",
    "2026-13-45",
    "2026-02-30",
    "2026/10/21",
    "2026-10-21 9:00",
  ])("gives no date for %j instead of a guess", (date) => {
    expect(toRfc2822(date)).toBe("");
    expect(toIsoDate(date)).toBe("");
  });

  it("leaves the date elements out of the feed when there is no date", () => {
    const entry = { locale: "en", url: "/en/entries/a/", title: "A", tags: [] };
    const feed = (date: string) =>
      buildRssXml(
        {
          locale: "en",
          entries: [{ ...entry, date }],
        } as unknown as Parameters<typeof buildRssXml>[0],
        "rss.en.xml",
      );

    expect(feed("2026-10-21")).toMatch(/<lastBuildDate>[^]+<pubDate>/u);
    expect(feed("")).toContain("<item>");
    expect(feed("")).not.toMatch(/pubDate|lastBuildDate/u);
  });

  it("gives a page its update date in the sitemap, or its own date without one", () => {
    const page = (kind: string, slug: string, updated?: string) => ({
      slug,
      url: `/en/${kind}/${slug}/`,
      date: "2026-10-21",
      updated,
    });
    const pages = (kind: string) => [
      page(kind, "test-changed", "2026-12-30"),
      page(kind, "test-unchanged"),
    ];
    const sitemap = buildSitemapXml({
      ko: { entries: [], projects: [], skills: [] },
      en: {
        entries: pages("entries"),
        projects: pages("projects"),
        skills: pages("skills"),
      },
    } as unknown as Parameters<typeof buildSitemapXml>[0]);

    for (const kind of ["entries", "projects", "skills"]) {
      expect(sitemap).toMatch(
        new RegExp(`/${kind}/test-changed/</loc>\\s*<lastmod>2026-12-30<`, "u"),
      );
      expect(sitemap).toMatch(
        new RegExp(
          `/${kind}/test-unchanged/</loc>\\s*<lastmod>2026-10-21<`,
          "u",
        ),
      );
    }
  });
});
