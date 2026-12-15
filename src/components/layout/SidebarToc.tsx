"use client";

import { cn } from "@/lib/utils";
import { useEffect, useMemo, useState } from "react";
import { useLanguage } from "./LanguageContext";
import { tocStore } from "./TocStore";

export interface TocItem {
  id: string;
  text: string;
  level: number;
}

export function SidebarToc() {
  const { language } = useLanguage();
  const [items, setItems] = useState<TocItem[]>([]);
  const [activeId, setActiveId] = useState<string>("");

  useEffect(() => {
    return tocStore.subscribe(setItems);
  }, []);

  useEffect(() => {
    if (items.length === 0) return;
    const updateActiveHeading = () => {
      const threshold = 160;
      const headings = items
        .map((item) => {
          const element = document.getElementById(item.id);
          if (!element) return null;
          return {
            id: item.id,
            top: element.getBoundingClientRect().top,
          };
        })
        .filter((item): item is { id: string; top: number } => item !== null);

      if (headings.length === 0) return;

      const current =
        headings.filter((heading) => heading.top <= threshold).at(-1) ??
        headings.reduce((closest, heading) =>
          Math.abs(heading.top - threshold) < Math.abs(closest.top - threshold)
            ? heading
            : closest,
        );

      setActiveId((prev) => (prev === current.id ? prev : current.id));
    };

    updateActiveHeading();
    window.addEventListener("scroll", updateActiveHeading, { passive: true });
    window.addEventListener("resize", updateActiveHeading);

    return () => {
      window.removeEventListener("scroll", updateActiveHeading);
      window.removeEventListener("resize", updateActiveHeading);
    };
  }, [items]);

  const activeItem = useMemo(
    () => items.find((item) => item.id === activeId),
    [activeId, items],
  );

  if (items.length === 0) {
    return <div className="hidden w-full min-[90rem]:block" />;
  }

  const content = (
    <div
      className="group flex h-auto max-h-[calc(100vh-var(--header-height)-2rem)] min-h-0 w-full flex-col overflow-hidden border-t border-border/80"
      data-toc-rail
    >
      <div className="shrink-0 px-1 pb-4 pt-5">
        <div className="flex items-center gap-2.5">
          <h2 className="shrink-0 font-display text-base font-semibold text-foreground">
            {language === "ko" ? "목차" : "On this page"}
          </h2>
          <div aria-hidden="true" className="h-px flex-1 bg-border/70" />
          <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
            {items.length}
          </span>
        </div>
        {activeItem ? (
          <p className="mt-2 line-clamp-1 text-xs text-foreground/65">
            {activeItem.text}
          </p>
        ) : null}
      </div>

      <div className="scrollbar-thin scrollbar-track-transparent group-hover:scrollbar-thumb-primary/20 flex min-h-0 flex-1 flex-col overflow-y-auto border-t border-border/50 py-2 scrollbar-thumb-border">
        {items.map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            title={item.text}
            className={cn(
              "relative -ml-px flex min-h-11 items-center truncate border-l-2 py-2 pr-1 text-[13px] font-semibold tracking-normal transition-colors focus-ring",
              activeId === item.id
                ? "border-primary text-primary-strong"
                : "border-border/50 text-foreground/70 hover:border-primary/60 hover:text-foreground",
            )}
            style={{
              paddingLeft: `${12 + Math.max(0, item.level - 2) * 12}px`,
            }}
          >
            <span className="relative">{item.text}</span>
          </a>
        ))}
        {items.length === 0 && (
          <p className="text-xs text-muted-foreground italic px-2">
            {language === "ko"
              ? "섹션을 찾을 수 없습니다."
              : "No sections found."}
          </p>
        )}
      </div>
    </div>
  );

  return (
    <nav
      aria-label={language === "ko" ? "글 목차" : "Table of contents"}
      className="sticky top-(--header-height) hidden w-full shrink-0 self-start pb-8 min-[90rem]:block"
    >
      {content}
    </nav>
  );
}
