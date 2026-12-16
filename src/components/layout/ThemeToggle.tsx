"use client";

import { getLocalizedString } from "@/lib/config/localized";
import type { LanguageCode, LocalizedString } from "@/lib/config/site-config";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import * as React from "react";

type ThemeName = "light" | "system" | "dark";

const THEME_OPTIONS: ReadonlyArray<{
  name: ThemeName;
  icon: typeof Sun;
  labelKey: "lightTheme" | "systemTheme" | "darkTheme";
}> = [
  { name: "light", icon: Sun, labelKey: "lightTheme" },
  { name: "system", icon: Monitor, labelKey: "systemTheme" },
  { name: "dark", icon: Moon, labelKey: "darkTheme" },
];

export interface ThemeToggleLabels {
  theme: LocalizedString;
  lightTheme: LocalizedString;
  systemTheme: LocalizedString;
  darkTheme: LocalizedString;
}

/**
 * Shared dark/light/system theme selector.
 *
 * Renders a segmented radiogroup so every option stays visible without
 * hover-only discovery (DESIGN.md notebook-navigation). The active state is a
 * framer-motion sliding thumb tinted with Action Blue instead of a shadow,
 * keeping the control low-chrome. Layout animation inherits reduced-motion
 * from the provider-level MotionConfig.
 *
 * Keyboard contract: the group is one tab stop (roving tabindex); Arrow keys
 * move selection between options, per the WAI-ARIA radio group pattern.
 */
export function ThemeToggle({
  labels,
  language,
  layoutId,
  className,
}: {
  labels: ThemeToggleLabels;
  language: LanguageCode | string;
  layoutId: string;
  className?: string;
}) {
  const { theme, setTheme } = useTheme();
  const optionRefs = React.useRef<Array<HTMLButtonElement | null>>([]);

  // Before next-themes resolves (first client render), no option matches;
  // fall back to the first option as the single tab stop.
  const activeIndex = THEME_OPTIONS.findIndex(
    (option) => option.name === theme,
  );
  const tabStopIndex = activeIndex >= 0 ? activeIndex : 0;

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step =
      event.key === "ArrowRight" || event.key === "ArrowDown"
        ? 1
        : event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? -1
          : 0;
    if (step === 0) return;
    event.preventDefault();
    const next =
      (tabStopIndex + step + THEME_OPTIONS.length) % THEME_OPTIONS.length;
    setTheme(THEME_OPTIONS[next].name);
    optionRefs.current[next]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label={getLocalizedString(labels.theme, language)}
      data-testid="theme-toggle"
      className={cn("notebook-control-group", className)}
      onKeyDown={handleKeyDown}
    >
      {THEME_OPTIONS.map((option, index) => {
        const isActive = theme === option.name;
        const label = getLocalizedString(labels[option.labelKey], language);
        const Icon = option.icon;
        return (
          <button
            key={option.name}
            ref={(node) => {
              optionRefs.current[index] = node;
            }}
            type="button"
            role="radio"
            aria-checked={isActive}
            tabIndex={index === tabStopIndex ? 0 : -1}
            onClick={() => setTheme(option.name)}
            className={cn(
              "hit-area-standard relative flex-col rounded-full p-2.5 transition-colors focus-ring",
              isActive
                ? "text-primary"
                : "text-foreground/45 hover:text-foreground",
            )}
            aria-label={label}
            title={label}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                aria-hidden="true"
                className="absolute inset-0 -z-0 rounded-full bg-primary/12"
                transition={{
                  type: "tween",
                  duration: 0.18,
                  ease: [0.16, 1, 0.3, 1],
                }}
              />
            )}
            <Icon className="relative z-10 h-5 w-5" />
          </button>
        );
      })}
    </div>
  );
}
