import { TocHydrator, tocStore } from "@/components/layout/TocStore";
import { render } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";

describe("TocStore", () => {
  beforeEach(() => {
    tocStore.clear();
  });

  it("should manage items and notify subscribers", () => {
    const mockItems = [
      { id: "h1", text: "Heading 1", level: 1 },
      { id: "h2", text: "Heading 2", level: 2 },
    ];
    const listener = vi.fn();

    const unsubscribe = tocStore.subscribe(listener);
    // Initial call upon subscription
    expect(listener).toHaveBeenCalledWith([]);

    tocStore.setItems(mockItems);
    expect(listener).toHaveBeenCalledWith(mockItems);

    unsubscribe();
    tocStore.setItems([]);
    // Should not be called after unsubscribe
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("should clear items", () => {
    tocStore.setItems([{ id: "test", text: "Test", level: 1 }]);
    const listener = vi.fn();
    tocStore.subscribe(listener);

    tocStore.clear();
    expect(listener).toHaveBeenCalledWith([]);
  });

  it("hydrates and clears items across component lifecycle", () => {
    const listener = vi.fn();
    const unsubscribe = tocStore.subscribe(listener);

    const { unmount } = render(
      <TocHydrator items={[{ id: "intro", text: "Intro", level: 2 }]} />,
    );

    expect(listener).toHaveBeenLastCalledWith([
      { id: "intro", text: "Intro", level: 2 },
    ]);

    unmount();
    expect(listener).toHaveBeenLastCalledWith([]);
    unsubscribe();
  });
});
