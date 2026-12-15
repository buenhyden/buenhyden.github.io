import { CodeCopyHydrator } from "@/components/content/CodeCopyHydrator";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

function renderCodeWindow(language: "ko" | "en") {
  return render(
    <div>
      <div className="code-block-wrapper">
        <pre>const answer = 42;</pre>
        <button
          type="button"
          data-copy-button="true"
          aria-label="Copy CODE code"
        >
          copy
        </button>
      </div>
      <CodeCopyHydrator language={language} />
    </div>,
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("CodeCopyHydrator", () => {
  it("copies the complete code block and announces success in Korean", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    renderCodeWindow("ko");
    const button = screen.getByRole("button", { name: "CODE 코드 복사" });
    fireEvent.click(button);

    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith("const answer = 42;"),
    );
    expect(button).toHaveAttribute("aria-label", "복사됨");
  });

  it("keeps the button usable and names a failed English copy", async () => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: vi.fn().mockRejectedValue(new Error("clipboard denied")),
      },
    });

    renderCodeWindow("en");
    const button = screen.getByRole("button", { name: "Copy CODE code" });
    fireEvent.click(button);

    await waitFor(() =>
      expect(button).toHaveAttribute(
        "aria-label",
        "Copy failed. Select the code and copy it manually.",
      ),
    );
    expect(button).not.toBeDisabled();
  });

  it("ignores repeat clicks while the copy result is still announced", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    renderCodeWindow("en");
    const button = screen.getByRole("button", { name: "Copy CODE code" });
    fireEvent.click(button);

    await waitFor(() => expect(button).toHaveAttribute("aria-label", "Copied"));
    fireEvent.click(button);

    expect(writeText).toHaveBeenCalledTimes(1);
  });
});
