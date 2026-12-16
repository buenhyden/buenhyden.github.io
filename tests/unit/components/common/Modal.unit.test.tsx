import { Modal } from "@/components/common/Modal";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

describe("Modal hardening", () => {
  it("uses a localized 44px close action with explicit button semantics", () => {
    render(
      <Modal isOpen onClose={vi.fn()} title="검색" closeLabel="검색 닫기">
        <button type="button">결과 열기</button>
      </Modal>,
    );

    const closeButton = screen.getByRole("button", { name: "검색 닫기" });
    expect(closeButton).toHaveAttribute("type", "button");
    expect(closeButton).toHaveClass("min-h-11", "min-w-11");
  });

  it("restores the body's existing overflow policy after closing", () => {
    document.body.style.overflow = "clip";
    const { rerender, unmount } = render(
      <Modal isOpen onClose={vi.fn()} title="Search" closeLabel="Close search">
        Search results
      </Modal>,
    );

    expect(document.body.style.overflow).toBe("hidden");

    rerender(
      <Modal
        isOpen={false}
        onClose={vi.fn()}
        title="Search"
        closeLabel="Close search"
      >
        Search results
      </Modal>,
    );
    expect(document.body.style.overflow).toBe("clip");

    unmount();
    expect(document.body.style.overflow).toBe("clip");
    document.body.style.overflow = "";
  });
});
