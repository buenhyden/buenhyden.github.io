"use client";

import { useEffect } from "react";

function resolveCodeLanguage(button: HTMLButtonElement): string {
  const configured = button.dataset.codeLanguage?.trim();
  if (configured) return configured;

  const currentLabel = button.getAttribute("aria-label") ?? "";
  return currentLabel.match(/^Copy\s+(.+?)\s+code$/i)?.[1] ?? "CODE";
}

export function CodeCopyHydrator({ language }: { language: "ko" | "en" }) {
  useEffect(() => {
    const timers = new Set<number>();
    const labels = {
      copied: language === "ko" ? "복사됨" : "Copied",
      unavailable:
        language === "ko"
          ? "복사하지 못했습니다. 코드를 선택해 직접 복사하세요."
          : "Copy failed. Select the code and copy it manually.",
    };
    const copyLabel = (button: HTMLButtonElement) => {
      const codeLanguage = resolveCodeLanguage(button);
      return language === "ko"
        ? `${codeLanguage} 코드 복사`
        : `Copy ${codeLanguage} code`;
    };
    const copyButtons = Array.from(
      document.querySelectorAll<HTMLButtonElement>(
        'button[data-copy-button="true"]',
      ),
    );
    copyButtons.forEach((button) => {
      button.setAttribute("aria-label", copyLabel(button));
      button.dataset.copyState ||= "idle";
    });

    const restoreButton = (
      button: HTMLButtonElement,
      originalHtml: string,
      originalLabel: string,
    ) => {
      if (!button.isConnected) return;
      button.innerHTML = originalHtml;
      button.setAttribute("aria-label", originalLabel);
      button.dataset.copyState = "idle";
      button.classList.remove(
        "ring-2",
        "ring-primary/50",
        "ring-destructive/50",
      );
    };

    const handleCopyClick = async (e: MouseEvent) => {
      const button = (e.target as HTMLElement).closest(
        'button[data-copy-button="true"]',
      ) as HTMLButtonElement | null;
      if (!button) return;
      if (button.dataset.copyState !== "idle") return;

      const wrapper = button.closest(".code-block-wrapper");
      if (!wrapper) return;

      const pre = wrapper.querySelector("pre");
      if (!pre) return;

      const codeText = pre.textContent || "";
      const originalHtml = button.innerHTML;
      const originalLabel = copyLabel(button);
      button.dataset.copyState = "pending";

      try {
        if (!navigator.clipboard?.writeText) {
          throw new Error("Clipboard API unavailable");
        }
        await navigator.clipboard.writeText(codeText);

        button.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-check text-green-500 scale-110 transition-transform"><path d="M20 6 9 17l-5-5"/></svg>`;
        button.setAttribute("aria-label", labels.copied);
        button.dataset.copyState = "success";
        button.classList.add("ring-2", "ring-primary/50");
      } catch {
        button.setAttribute("aria-label", labels.unavailable);
        button.dataset.copyState = "error";
        button.classList.add("ring-2", "ring-destructive/50");
      } finally {
        const timer = window.setTimeout(() => {
          timers.delete(timer);
          restoreButton(button, originalHtml, originalLabel);
        }, 2000);
        timers.add(timer);
      }
    };

    document.addEventListener("click", handleCopyClick);
    return () => {
      document.removeEventListener("click", handleCopyClick);
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, [language]);

  return null;
}
