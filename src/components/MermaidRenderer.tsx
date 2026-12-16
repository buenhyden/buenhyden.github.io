"use client";

import mermaid from "mermaid";
import { useEffect } from "react";

function getMermaidTheme(): "dark" | "default" {
  return document.documentElement.classList.contains("dark")
    ? "dark"
    : "default";
}

export function MermaidRenderer() {
  useEffect(() => {
    let cancelled = false;
    let isRendering = false;
    let pendingTheme: "dark" | "default" | null = null;
    let lastRenderedTheme: "dark" | "default" | null = null;
    let renderIndex = 0;

    const initAndRender = async (theme: "dark" | "default") => {
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: "strict",
        theme,
        fontFamily: "var(--font-sans)",
      });

      const nodes = Array.from(
        document.querySelectorAll<HTMLElement>(".mermaid"),
      );
      for (const element of nodes) {
        if (!element.dataset.mermaidSource) {
          element.dataset.mermaidSource = element.textContent ?? "";
        }

        const source = element.dataset.mermaidSource.trim();
        if (!source) {
          element.replaceChildren();
          continue;
        }

        const { svg, bindFunctions } = await mermaid.render(
          `mermaid-${theme}-${renderIndex}`,
          source,
          element,
        );
        renderIndex += 1;

        if (cancelled) {
          return;
        }

        element.innerHTML = svg;
        bindFunctions?.(element);
      }

      lastRenderedTheme = theme;
    };

    const flushRenderQueue = async () => {
      if (cancelled || isRendering) {
        return;
      }

      isRendering = true;
      try {
        while (pendingTheme && !cancelled) {
          const theme = pendingTheme;
          pendingTheme = null;
          await initAndRender(theme);
        }
      } catch (error) {
        console.error(error);
      } finally {
        isRendering = false;
      }
    };

    const scheduleRender = (theme: "dark" | "default") => {
      if (cancelled || (!isRendering && lastRenderedTheme === theme)) {
        return;
      }

      pendingTheme = theme;
      void flushRenderQueue();
    };

    scheduleRender(getMermaidTheme());

    const observer = new MutationObserver(() => {
      scheduleRender(getMermaidTheme());
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, []);

  return null;
}
