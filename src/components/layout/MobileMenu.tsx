"use client";

import { SectionEyebrow } from "@/components/system/primitives/SectionEyebrow";
import { useMobileMenu } from "@/contexts/MobileMenuContext";
import type {
  LanguageCode,
  LocalizedString,
  MenuItem,
  SiteConfig,
} from "@/lib/config/site-config";
import { getLocalizedString } from "@/lib/config/localized";
import { overlayVariants, standardTransition } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, Search, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  crossSiteHref,
  primaryNavigationItems,
} from "@/lib/navigation/site-navigation";
import { useLanguage } from "./LanguageContext";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { ThemeToggle } from "./ThemeToggle";

interface MobileMenuProps {
  items: MenuItem[];
  siteConfig: SiteConfig;
}

export function MobileMenu({ items, siteConfig }: MobileMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const { language, defaultLanguage, mounted } = useLanguage();
  const portalTarget = mounted ? document.body : null;
  const { closeAll } = useMobileMenu();
  const pathname = usePathname();
  const previousPathname = useRef(pathname);
  const currentPath = pathname || "";
  const currentLanguage = (
    language === "ko" || language === "en"
      ? language
      : siteConfig.params.defaultLanguageCode
  ) as LanguageCode;
  const menuText = siteConfig.params.uiText.mobileMenu;
  const t = (value: LocalizedString) =>
    getLocalizedString(value, currentLanguage);

  const toLocalizedPath = (rawUrl: string) => {
    const normalized = rawUrl.startsWith("/") ? rawUrl : `/${rawUrl}`;
    if (language === defaultLanguage) return normalized;
    if (normalized === "/") return `/${language}/`;
    if (normalized === `/${language}` || normalized.startsWith(`/${language}/`))
      return normalized;
    return `/${language}${normalized}`;
  };

  const openMenu = () => {
    closeAll();
    setIsOpen(true);
  };

  useEffect(() => {
    if (previousPathname.current !== pathname) {
      previousPathname.current = pathname;
      setIsOpen(false);
    }
  }, [pathname]);

  useEffect(() => {
    if (!isOpen) return;
    const focusableSelector = [
      "a[href]",
      "button:not([disabled])",
      'input:not([disabled]):not([type="hidden"])',
      "select:not([disabled])",
      "textarea:not([disabled])",
      '[tabindex]:not([tabindex="-1"])',
    ].join(",");
    const main = document.querySelector<HTMLElement>("#main-content");
    const footer = document.querySelector<HTMLElement>(
      'footer[data-site-colophon="editorial"]',
    );
    const backgroundRegions = [main, footer].filter(
      (region): region is HTMLElement => region !== null,
    );
    const previousOverflow = document.body.style.overflow;
    const previousRegionState = backgroundRegions.map((region) => ({
      region,
      ariaHidden: region.getAttribute("aria-hidden"),
      inert: region.hasAttribute("inert"),
    }));

    document.body.style.overflow = "hidden";
    for (const region of backgroundRegions) {
      region.setAttribute("aria-hidden", "true");
      region.setAttribute("inert", "");
    }

    const focusFirstControl = () => {
      // Start on the first destination; the close control stays one Shift+Tab away.
      const firstFocusable =
        dialogRef.current?.querySelector<HTMLElement>("nav a[href]") ??
        dialogRef.current?.querySelector<HTMLElement>(focusableSelector);
      (firstFocusable ?? dialogRef.current)?.focus();
    };
    const focusFrame = window.requestAnimationFrame(focusFirstControl);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsOpen(false);
        triggerRef.current?.focus();
        return;
      }
      if (event.key !== "Tab") return;

      const focusableElements = Array.from(
        dialogRef.current?.querySelectorAll<HTMLElement>(focusableSelector) ??
          [],
      ).filter(
        (element) =>
          element.getAttribute("aria-hidden") !== "true" &&
          element.tabIndex >= 0,
      );
      if (focusableElements.length === 0) {
        event.preventDefault();
        dialogRef.current?.focus();
        return;
      }

      const firstFocusable = focusableElements[0];
      const lastFocusable = focusableElements.at(-1);
      if (
        event.shiftKey &&
        (document.activeElement === firstFocusable ||
          document.activeElement === dialogRef.current)
      ) {
        event.preventDefault();
        lastFocusable?.focus();
      } else if (!event.shiftKey && document.activeElement === lastFocusable) {
        event.preventDefault();
        firstFocusable.focus();
      }
    };

    const handleResize = () => {
      if (
        wrapperRef.current &&
        window.getComputedStyle(wrapperRef.current).display === "none"
      )
        setIsOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleResize);
    return () => {
      window.cancelAnimationFrame(focusFrame);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleResize);
      document.body.style.overflow = previousOverflow;
      for (const { region, ariaHidden, inert } of previousRegionState) {
        if (ariaHidden === null) {
          region.removeAttribute("aria-hidden");
        } else {
          region.setAttribute("aria-hidden", ariaHidden);
        }
        if (!inert) region.removeAttribute("inert");
      }
    };
  }, [isOpen]);

  const itemIdentifier = (item: MenuItem) =>
    item.identifier || item.url.split("/").filter(Boolean).at(-1) || "";
  const primaryItems = primaryNavigationItems(items, siteConfig.site, {
    identifier: "search",
    name: t(menuText.search),
    url: "/search/",
    weight: 40,
  });
  const crossLink = siteConfig.menus?.cross;

  return (
    <div ref={wrapperRef} className="lg:hidden">
      <button
        ref={triggerRef}
        onClick={() => (isOpen ? setIsOpen(false) : openMenu())}
        className="flex min-h-11 min-w-11 items-center justify-center text-foreground/62 transition-colors hover:text-primary-strong focus-ring"
        aria-label={
          isOpen ? t(menuText.closeGlobalMenu) : t(menuText.openGlobalMenu)
        }
        aria-expanded={isOpen}
        aria-controls="mobile-global-menu"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={isOpen ? "close" : "open"}
            initial={{ opacity: 0, rotate: -90 }}
            animate={{ opacity: 1, rotate: 0 }}
            exit={{ opacity: 0, rotate: 90 }}
            transition={standardTransition}
          >
            {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </motion.div>
        </AnimatePresence>
      </button>

      {/* Portaled to <body>: the header has a backdrop-filter, which would make
          it the containing block for these fixed layers and clip them to its
          height. */}
      {portalTarget
        ? createPortal(
            <AnimatePresence>
              {isOpen && (
                <>
                  <motion.div
                    variants={overlayVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    aria-hidden="true"
                    data-mobile-menu-backdrop
                    onClick={() => setIsOpen(false)}
                    className="fixed inset-0 z-40 bg-background/78 backdrop-blur-sm"
                  />
                  <motion.div
                    ref={dialogRef}
                    id="mobile-global-menu"
                    role="dialog"
                    aria-modal="true"
                    aria-label={t(menuText.navigationLabel)}
                    tabIndex={-1}
                    initial={{ opacity: 0, y: -12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={standardTransition}
                    className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-background text-foreground"
                  >
                    <nav
                      className="layout-safe-gutter mobile-menu-safe-bottom mx-auto flex w-full max-w-(--layout-max-width) flex-col pt-[calc(var(--safe-area-top)+1.75rem)]"
                      aria-label={t(menuText.navigationLabel)}
                    >
                      <div className="flex items-start justify-between gap-4 border-b border-border/70 pb-5">
                        <div>
                          <SectionEyebrow>
                            {t(menuText.menuLabel)}
                          </SectionEyebrow>
                          <p className="mt-1 font-display text-xl font-semibold">
                            {t(menuText.sectionsAndTools)}
                          </p>
                        </div>
                        {/* The full-viewport dialog covers the header trigger, so it
                      carries its own visible close control. */}
                        <button
                          type="button"
                          onClick={() => {
                            setIsOpen(false);
                            triggerRef.current?.focus();
                          }}
                          aria-label={t(menuText.closeGlobalMenu)}
                          data-mobile-menu-close
                          className="-mr-2 flex min-h-11 min-w-11 shrink-0 items-center justify-center text-foreground/72 transition-colors hover:text-primary-strong focus-ring"
                        >
                          <X className="h-5 w-5" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="flex flex-col">
                        {primaryItems.map((item) => {
                          const identifier = itemIdentifier(item);
                          const localizedPath = toLocalizedPath(item.url);
                          const normalizedLocalizedPath =
                            localizedPath.replace(/\/+$/, "") || "/";
                          const normalizedCurrentPath =
                            currentPath.replace(/\/+$/, "") || "/";
                          const isActive =
                            normalizedCurrentPath === normalizedLocalizedPath ||
                            normalizedCurrentPath.startsWith(
                              `${normalizedLocalizedPath}/`,
                            );

                          return (
                            <Link
                              key={`${identifier}:${item.url}`}
                              href={localizedPath}
                              prefetch={false}
                              title={item.title}
                              onClick={() => setIsOpen(false)}
                              aria-current={isActive ? "page" : undefined}
                              className={cn(
                                "flex min-h-14 items-center border-b border-border/60 font-display text-lg font-semibold transition-colors focus-ring",
                                isActive
                                  ? "text-primary-strong"
                                  : "text-foreground/76 hover:text-foreground",
                              )}
                            >
                              {identifier === "search" ? (
                                <Search
                                  className="mr-3 h-4 w-4 text-primary-strong"
                                  aria-hidden="true"
                                />
                              ) : null}
                              {item.localizedName
                                ? t(item.localizedName)
                                : item.name}
                            </Link>
                          );
                        })}
                        {crossLink ? (
                          <a
                            href={crossSiteHref(
                              crossLink,
                              currentLanguage,
                              siteConfig.params.defaultLanguageCode,
                            )}
                            title={crossLink.title}
                            data-cross-site={crossLink.identifier ?? ""}
                            onClick={() => setIsOpen(false)}
                            className="mt-3 flex min-h-14 items-center border-y border-border/60 font-display text-lg font-semibold text-foreground/76 transition-colors hover:text-foreground focus-ring"
                          >
                            {crossLink.localizedName
                              ? t(crossLink.localizedName)
                              : crossLink.name}
                          </a>
                        ) : null}
                      </div>

                      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-border/70 pt-5">
                        <div className="space-y-1">
                          <SectionEyebrow>
                            {t(menuText.language)}
                          </SectionEyebrow>
                          <p className="text-sm font-semibold text-foreground/80">
                            {t(menuText.languageHelp)}
                          </p>
                        </div>
                        <LanguageSwitcher />
                      </div>

                      {mounted && (
                        <div className="mt-5 flex items-center justify-between gap-3 border-t border-border/70 pt-5">
                          <p className="text-sm font-semibold text-foreground/80">
                            {t(menuText.theme)}
                          </p>
                          <ThemeToggle
                            labels={menuText}
                            language={currentLanguage}
                            layoutId="theme-thumb-mobile"
                          />
                        </div>
                      )}
                    </nav>
                  </motion.div>
                </>
              )}
            </AnimatePresence>,
            portalTarget,
          )
        : null}
    </div>
  );
}
