import { markdownToHtml } from "@/lib/markdown";
import { describe, expect, it } from "vitest";

// Classification codes such as `P1:CS2023` are prose, not directives: the
// renderer must keep them as text.
describe("colon-joined text", () => {
  it("keeps name:value tokens as text", { timeout: 20000 }, async () => {
    const html = await markdownToHtml(
      "P1:CS2023, P5:SFIA:NTDS and Industry:ID",
      "posts",
    );
    expect(html).toContain("P1:CS2023, P5:SFIA:NTDS and Industry:ID");
    expect(html).not.toMatch(/<(cs2023|sfia|ntds|id)>/i);
  });
});
