"use client";

import { ChevronUp } from "lucide-react";
import { useEffect, useState } from "react";
import { useLanguage } from "./LanguageContext";

export function BackToTop() {
  const [isVisible, setIsVisible] = useState(false);
  const { language } = useLanguage();

  useEffect(() => {
    const toggleVisibility = () => {
      if (window.pageYOffset > 300) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    toggleVisibility();
    window.addEventListener("scroll", toggleVisibility, { passive: true });
    return () => window.removeEventListener("scroll", toggleVisibility);
  }, []);

  const scrollToTop = () => {
    const prefersReducedMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  };

  if (!isVisible) return null;

  return (
    <button
      type="button"
      onClick={scrollToTop}
      className="safe-area-fab fixed z-50 rounded-lg border border-border/70 bg-panel p-4 text-foreground/78 transition-colors outline-none hover:border-primary/30 hover:text-primary-strong focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      aria-label={language === "ko" ? "맨 위로" : "Back to top"}
    >
      <ChevronUp className="w-5 h-5" aria-hidden="true" />
    </button>
  );
}
