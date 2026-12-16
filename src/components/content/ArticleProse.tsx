"use client";

import * as React from "react";

function replaceFailedImage(image: HTMLImageElement, fallbackLabel: string) {
  if (!image.parentNode) return;

  const alt = image.getAttribute("alt")?.trim() ?? "";
  const media = image.closest("picture") ?? image;

  if (!alt) {
    media.remove();
    return;
  }

  const accessibleLabel = `${fallbackLabel}: ${alt}`;
  const fallback = document.createElement("span");

  fallback.className = "notebook-media-missing";
  fallback.dataset.recoveryState = "missing-media";
  fallback.setAttribute("role", "img");
  fallback.setAttribute("aria-label", accessibleLabel);
  fallback.textContent = accessibleLabel;

  media.replaceWith(fallback);
}

export function ArticleProse({
  className,
  html,
  language,
  readerMode,
}: {
  className: string;
  html: string;
  language: "ko" | "en";
  readerMode?: "essay" | "til";
}) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const fallbackLabel =
    language === "ko" ? "이미지를 불러올 수 없습니다" : "Image unavailable";

  React.useEffect(() => {
    rootRef.current
      ?.querySelectorAll<HTMLImageElement>("img")
      .forEach((image) => {
        if (image.complete && image.naturalWidth === 0) {
          replaceFailedImage(image, fallbackLabel);
        }
      });
  }, [fallbackLabel, html]);

  return (
    <div
      ref={rootRef}
      className={className}
      data-reader-prose={readerMode}
      onErrorCapture={(event) => {
        const target = event.target as HTMLImageElement;
        if (target.tagName === "IMG") {
          replaceFailedImage(target, fallbackLabel);
        }
      }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
