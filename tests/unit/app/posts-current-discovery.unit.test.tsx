import koPage, {
  generateMetadata as koMetadata,
  generateStaticParams as koParams,
} from "@/app/posts/[...slug]/page";
import enPage, {
  generateMetadata as enMetadata,
  generateStaticParams as enParams,
} from "@/app/[lang]/[...slug]/page";
import { describe, expect, it, vi } from "vitest";

// These page functions receive a route map built from public source files.
// The Area route cases below use a synthetic descriptor and no post routes.
vi.mock("@/generated/route-map.json", () => ({ default: {} }));

vi.mock("@/components/content/SectionIndexPage", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("@/components/content/SectionIndexPage")
  >()),
  getPostsAreaDescriptors: async (locale: "ko" | "en") => [
    {
      slug: "security",
      href: `${locale === "en" ? "/en" : ""}/posts/areas/security/`,
      label: locale === "ko" ? "보안" : "Security",
      locale,
      primaryEntries: [],
      relatedEntries: [],
    },
  ],
}));

describe("current Posts Area discovery routes", () => {
  it("emits an exact registered Korean Area param", async () => {
    const ko = await koParams();
    expect(ko.some(({ slug }) => slug.join("/") === "areas/security")).toBe(
      true,
    );
  });

  it("emits an exact registered English Area param", async () => {
    const en = await enParams();
    expect(
      en.some(
        ({ lang, slug }) =>
          lang === "en" && slug.join("/") === "posts/areas/security",
      ),
    ).toBe(true);
  });

  it("uses the same registered Area canonical in metadata and rejects nested or unknown Area names", async () => {
    const ko = (slug: string[]) => ({ params: Promise.resolve({ slug }) });
    const en = (slug: string[]) => ({
      params: Promise.resolve({ lang: "en", slug }),
    });
    expect(
      (await koMetadata(ko(["areas", "security"]))).alternates?.canonical,
    ).toBe("/posts/areas/security/");
    expect(
      (await enMetadata(en(["posts", "areas", "security"]))).alternates
        ?.canonical,
    ).toBe("/en/posts/areas/security/");
    expect(await koMetadata(ko(["areas", "unknown"]))).toEqual({
      title: "Page Not Found",
    });
    expect(
      await enMetadata(en(["posts", "areas", "security", "extra"])),
    ).toEqual({ title: "Page Not Found" });
  });

  it("renders an unknown Korean Area through the real page boundary as ordinary notFound", async () => {
    await expect(
      koPage({ params: Promise.resolve({ slug: ["areas", "unknown"] }) }),
    ).rejects.toThrow(/NEXT_HTTP_ERROR_FALLBACK;404/);
  });

  it("rejects a nested English Area at the page boundary", async () => {
    await expect(
      enPage({
        params: Promise.resolve({
          lang: "en",
          slug: ["posts", "areas", "security", "extra"],
        }),
      }),
    ).rejects.toThrow(/NEXT_HTTP_ERROR_FALLBACK;404/);
  });
});
