import { AnalyticsRuntime } from "@/components/analytics/AnalyticsRuntime";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const analyticsMocks = vi.hoisted(() => {
  let storedConsent: "granted" | "denied" | null = null;
  return {
    bootstrapAnalytics: vi.fn(),
    getStoredConsentState: vi.fn(() => storedConsent),
    setStoredConsentState: vi.fn((state: "granted" | "denied") => {
      storedConsent = state;
    }),
    trackPageView: vi.fn(),
    updateConsent: vi.fn(),
    reset() {
      storedConsent = null;
    },
  };
});

vi.mock("@/lib/analytics/gtag", () => analyticsMocks);

vi.mock("@/components/layout/LanguageContext", () => ({
  useLanguage: () => ({
    language: "ko",
    defaultLanguage: "ko",
  }),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/posts/",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("next/script", () => ({
  default: ({ id, src }: { id?: string; src?: string }) => (
    <script data-testid={id ?? "external-script"} data-src={src} />
  ),
}));

type RuntimeProps = ComponentProps<typeof AnalyticsRuntime> & {
  adsEnabled?: boolean;
  adsensePublisherId?: string;
};

const runtimeProps: RuntimeProps = {
  measurementId: "G-TEST",
  adsEnabled: true,
  adsensePublisherId: "ca-pub-test",
};

describe("AnalyticsRuntime", () => {
  beforeEach(() => {
    analyticsMocks.reset();
    vi.clearAllMocks();
  });

  it("does not initialize analytics or load vendor scripts before explicit consent", async () => {
    render(<AnalyticsRuntime {...runtimeProps} />);

    await waitFor(() => {
      expect(analyticsMocks.getStoredConsentState).toHaveBeenCalled();
    });
    expect(analyticsMocks.bootstrapAnalytics).not.toHaveBeenCalled();
    expect(analyticsMocks.trackPageView).not.toHaveBeenCalled();
    expect(screen.queryByTestId("external-script")).toBeNull();
  });

  it("localizes consent controls and loads analytics and ads only after approval", async () => {
    render(<AnalyticsRuntime {...runtimeProps} />);

    fireEvent.click(screen.getByRole("button", { name: /개인정보/ }));
    expect(
      screen.getByRole("dialog", { name: "분석 및 광고 동의" }),
    ).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: "허용" }));

    await waitFor(() => {
      expect(analyticsMocks.bootstrapAnalytics).toHaveBeenCalledWith("G-TEST");
      expect(analyticsMocks.trackPageView).toHaveBeenCalledWith("/posts/");
    });
    expect(screen.getByTestId("google-tag-manager")).toHaveAttribute(
      "data-src",
      expect.stringContaining("G-TEST"),
    );
    expect(screen.getByTestId("google-adsense")).toHaveAttribute(
      "data-src",
      expect.stringContaining("ca-pub-test"),
    );
  });

  it.each(["닫기", "허용", "거부"])(
    "returns focus to the settings trigger after %s",
    (action) => {
      render(<AnalyticsRuntime {...runtimeProps} />);
      const trigger = screen.getByRole("button", { name: /개인정보 설정/ });
      fireEvent.click(trigger);
      const actionButton = screen.getByRole("button", { name: action });
      actionButton.focus();
      fireEvent.click(actionButton);
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(trigger).toHaveFocus();
    },
  );

  it("dismisses the panel with Escape and returns focus without changing consent", () => {
    render(<AnalyticsRuntime {...runtimeProps} />);
    const trigger = screen.getByRole("button", { name: /개인정보 설정/ });
    fireEvent.click(trigger);
    const dialog = screen.getByRole("dialog");
    screen.getByRole("button", { name: "닫기" }).focus();
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(analyticsMocks.setStoredConsentState).not.toHaveBeenCalled();
  });

  it("dismisses with Escape while focus remains on the trigger", () => {
    render(<AnalyticsRuntime {...runtimeProps} />);
    const trigger = screen.getByRole("button", { name: /개인정보 설정/ });
    trigger.focus();
    fireEvent.click(trigger);
    fireEvent.keyDown(trigger, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
