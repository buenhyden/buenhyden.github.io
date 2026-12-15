import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const setTheme = vi.fn();
let currentTheme: string | undefined = "light";

vi.mock("next-themes", () => ({
  useTheme: () => ({ theme: currentTheme, setTheme }),
}));

vi.mock("framer-motion", () => ({
  motion: {
    span: ({
      children,
      layoutId,
      transition,
      ...props
    }: React.HTMLAttributes<HTMLSpanElement> & {
      layoutId?: string;
      transition?: {
        type?: string;
        duration?: number;
        ease?: ReadonlyArray<number>;
      };
    }) => {
      void layoutId;
      return (
        <span
          {...props}
          data-motion-duration={transition?.duration}
          data-motion-ease={
            transition?.ease ? JSON.stringify(transition.ease) : undefined
          }
          data-motion-type={transition?.type}
        >
          {children}
        </span>
      );
    },
  },
}));

const labels = {
  theme: { default: "Theme", ko: "테마", en: "Theme" },
  lightTheme: { default: "Light theme", ko: "라이트 테마", en: "Light theme" },
  systemTheme: {
    default: "System theme",
    ko: "시스템 테마",
    en: "System theme",
  },
  darkTheme: { default: "Dark theme", ko: "다크 테마", en: "Dark theme" },
};

function renderToggle(language = "en") {
  return render(
    <ThemeToggle labels={labels} language={language} layoutId="test-thumb" />,
  );
}

describe("ThemeToggle", () => {
  it("exposes an accessible radiogroup name and three radios", () => {
    renderToggle();

    const group = screen.getByRole("radiogroup", { name: "Theme" });
    const radios = screen.getAllByRole("radio");

    expect(group).toBeTruthy();
    expect(radios).toHaveLength(3);
    expect(screen.getByRole("radio", { name: "Light theme" })).toBeTruthy();
  });

  it("marks only the active option checked and tabbable", () => {
    currentTheme = "dark";
    renderToggle();

    const dark = screen.getByRole("radio", { name: "Dark theme" });
    const light = screen.getByRole("radio", { name: "Light theme" });

    expect(dark.getAttribute("aria-checked")).toBe("true");
    expect(dark.tabIndex).toBe(0);
    expect(light.getAttribute("aria-checked")).toBe("false");
    expect(light.tabIndex).toBe(-1);
  });

  it("keeps the first option as tab stop before the theme resolves", () => {
    currentTheme = undefined;
    renderToggle();

    const radios = screen.getAllByRole("radio");
    expect(radios[0].tabIndex).toBe(0);
    expect(radios[1].tabIndex).toBe(-1);
  });

  it("moves selection with arrow keys and wraps at the edges", () => {
    currentTheme = "light";
    renderToggle();

    const group = screen.getByRole("radiogroup", { name: "Theme" });

    fireEvent.keyDown(group, { key: "ArrowRight" });
    expect(setTheme).toHaveBeenLastCalledWith("system");

    fireEvent.keyDown(group, { key: "ArrowLeft" });
    expect(setTheme).toHaveBeenLastCalledWith("dark");
  });

  it("moves the active marker with a short non-bouncy editorial transition", () => {
    currentTheme = "light";
    const { container } = renderToggle();
    const marker = container.querySelector("[data-motion-type]");

    expect(marker).toHaveAttribute("data-motion-type", "tween");
    expect(marker).toHaveAttribute("data-motion-duration", "0.18");
    expect(marker).toHaveAttribute(
      "data-motion-ease",
      JSON.stringify([0.16, 1, 0.3, 1]),
    );
  });
});
