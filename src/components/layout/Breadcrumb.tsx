"use client";

import { cn } from "@/lib/utils";
import { ChevronRight, Home } from "lucide-react";
import Link from "next/link";
import React from "react";
import { useLanguage } from "./LanguageContext";

interface BreadcrumbItem {
  label: string;
  href?: string;
  active?: boolean;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
  className?: string;
}

export function Breadcrumb({ items, className }: BreadcrumbProps) {
  const { language, defaultLanguage } = useLanguage();
  const homePath = language === defaultLanguage ? "/" : `/${language}/`;
  const activeIndex = items.findIndex((item) => item.active);

  return (
    <nav
      className={cn(
        "flex max-w-full items-center overflow-hidden border-y border-border/70 py-2 text-sm font-medium",
        className,
      )}
      aria-label="Breadcrumb"
    >
      <ol className="flex min-w-0 flex-1 flex-nowrap items-center space-x-1 overflow-hidden sm:space-x-2">
        <li className="flex items-center">
          <Link
            href={homePath}
            className="inline-flex h-11 w-11 items-center justify-center text-muted-foreground transition-colors hover:text-foreground focus-ring"
          >
            <Home className="h-4 w-4" />
            <span className="sr-only">{language === "ko" ? "홈" : "Home"}</span>
          </Link>
        </li>
        {items.map((item, index) => {
          const collapsesOnPhone = activeIndex > 0 && index < activeIndex;
          const beginsCollapsedTail = activeIndex > 0 && index === activeIndex;

          return (
            <React.Fragment key={index}>
              {beginsCollapsedTail ? (
                <li
                  className="flex shrink-0 items-center sm:hidden"
                  aria-hidden="true"
                  data-breadcrumb-collapse
                >
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/30" />
                  <span className="px-2 text-muted-foreground/50">…</span>
                </li>
              ) : null}

              <li
                className={cn(
                  "group min-w-0 items-center",
                  collapsesOnPhone ? "hidden sm:flex" : "flex",
                )}
              >
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/30" />
                <div className="ml-1 min-w-0 sm:ml-3">
                  {item.active ? (
                    <span
                      className="block max-w-[120px] truncate px-1 py-1 font-medium text-foreground/80 sm:max-w-[180px] md:max-w-[240px]"
                      aria-current="page"
                      title={item.label}
                    >
                      {item.label}
                    </span>
                  ) : item.href ? (
                    <Link
                      href={item.href}
                      className="hit-area-extend block px-1 py-1 font-medium capitalize text-muted-foreground underline decoration-border/70 underline-offset-4 transition-colors hover:text-foreground hover:decoration-primary/60"
                    >
                      {/* Truncation lives on an inner span: overflow-hidden on
                          the link itself would clip the hit-area overlay. */}
                      <span
                        className="block max-w-[90px] truncate sm:max-w-[130px] md:max-w-[160px]"
                        title={item.label.replace(/-/g, " ")}
                      >
                        {item.label.replace(/-/g, " ")}
                      </span>
                    </Link>
                  ) : (
                    <span
                      className="block max-w-[90px] truncate px-1 py-1 font-medium capitalize text-muted-foreground sm:max-w-[130px] md:max-w-[160px]"
                      data-breadcrumb-static
                      title={item.label.replace(/-/g, " ")}
                    >
                      {item.label.replace(/-/g, " ")}
                    </span>
                  )}
                </div>
              </li>
            </React.Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
