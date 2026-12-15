import registry from "../../../config/contracts/document-profile-registry.json" with { type: "json" };
import { resolveContentProfile } from "../../../scripts/lib/content/content-profile-materializer.mjs";
import { normalizeContentDate, parseContentDateToUtc } from "../../../scripts/lib/content/content-date.mjs";
import { parseMarkdownDocument, splitMarkdownFrontmatter } from "../../../scripts/lib/docs/governed-markdown-parsing.mjs";

/** Preserve authored scalar types and body bytes at the same boundary as the producer. */
export function parseContentSource(raw: string, sourcePath: string): { data: Record<string, unknown>; content: string } {
  const source = raw.replace(/^\uFEFF/u, "");
  const parsed = parseMarkdownDocument(source, sourcePath);
  if (parsed.findings.length) throw new TypeError(`Invalid content frontmatter: ${parsed.findings.map(({ code }: { code: string }) => code).join(", ")}`);
  return { data: parsed.frontmatter as Record<string, unknown>, content: splitMarkdownFrontmatter(source, { allowAdjacentClosing: true })!.body };
}

const profiles = registry.profiles.filter(
  (profile) => profile.layer === "content" && profile.enforcement === "semantic-enforced",
);

/** Apply the same current profile to generated metadata and live source reads. */
export function normalizeSourceDate(data: Record<string, unknown>, sourcePath: string): string | undefined {
  if (Object.hasOwn(data, "date") && !parseContentDateToUtc(data.date))
    throw new TypeError("Content date must be an authored calendar date or UTC/offset timestamp string");
  const profile = typeof data.type === "string"
    ? resolveContentProfile({ registry: { profiles }, targetPath: `content/${sourcePath}`, type: data.type })
    : undefined;
  return normalizeContentDate(data.date, { required: profile?.frontmatter?.required?.includes("date") ?? false });
}
