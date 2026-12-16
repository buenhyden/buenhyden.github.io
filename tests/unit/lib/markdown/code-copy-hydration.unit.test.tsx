import { CodeCopyHydrator } from "@/components/content/CodeCopyHydrator";
import { markdownToHtml } from "@/lib/markdown";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

describe("localized code window hydration", () => {
  it("keeps the source language in a Korean copy button after hydration", async () => {
    const html = await markdownToHtml(
      "```python\nx = 1\n```\n",
      "blog",
      undefined,
      "ko",
    );
    render(
      <>
        <div dangerouslySetInnerHTML={{ __html: html }} />
        <CodeCopyHydrator language="ko" />
      </>,
    );
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "PYTHON 코드 복사" }),
      ).toHaveAttribute("data-code-language", "PYTHON"),
    );
  }, 30_000);
});
