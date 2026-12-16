import { generateMetadata as koMetadata } from "@/app/categories/[[...slug]]/page";
import { generateMetadata as enMetadata } from "@/app/[lang]/[...slug]/page";
import { getAllTaxonomies } from "@/lib/posts";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/posts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/posts")>()),
  getAllTaxonomies: vi.fn(),
}));

const ko = (slug: string) => ({ params: Promise.resolve({ slug: [slug] }) });
const en = (slug: string) => ({
  params: Promise.resolve({ lang: "en", slug: ["categories", slug] }),
});

describe("current and retired category routes", () => {
  beforeEach(() => {
    vi.mocked(getAllTaxonomies).mockReset();
    vi.mocked(getAllTaxonomies).mockResolvedValue([
      { slug: "coding-test" },
    ] as Awaited<ReturnType<typeof getAllTaxonomies>>);
  });

  it("keeps a current ordinary category in both route owners", async () => {
    expect((await koMetadata(ko("coding-test"))).alternates?.canonical).toBe(
      "/categories/coding-test/",
    );
    expect((await enMetadata(en("coding-test"))).alternates?.canonical).toBe(
      "/en/categories/coding-test/",
    );
  });

  it("does not give retired category names compatibility metadata", async () => {
    expect(await koMetadata(ko("security-cryptography"))).toEqual({
      title: "Page Not Found",
    });
    expect(await enMetadata(en("security-cryptography"))).toEqual({
      title: "Page Not Found",
    });
    expect(await enMetadata(en("web-emerging-technologies"))).toEqual({
      title: "Page Not Found",
    });
  });
});
