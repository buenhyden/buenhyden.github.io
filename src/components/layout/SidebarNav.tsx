"use client";

import { useMobileMenu } from "@/contexts/MobileMenuContext";
import { overlayVariants, slideFromLeftVariants } from "@/lib/motion";
import type { FolderTreeNode } from "@/lib/posts";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, ChevronRight, FileText, Folder } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { useLanguage } from "./LanguageContext";

function normalizePath(pathname: string): string {
  const normalized = pathname.replace(/\/+$/, "");
  return normalized.length > 0 ? normalized : "/";
}

function toLocalizedPath(
  rawPath: string | undefined,
  language: string,
  defaultLanguage: string,
): string | undefined {
  if (!rawPath) return undefined;
  if (/^https?:\/\//i.test(rawPath)) return rawPath;

  const normalized = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
  if (normalized.startsWith("/posts/") || normalized.startsWith("/en/posts/"))
    return normalized;
  if (language === defaultLanguage) return normalized;
  if (normalized === "/") return `/${language}/`;
  if (normalized === `/${language}` || normalized.startsWith(`/${language}/`)) {
    return normalized;
  }
  return `/${language}${normalized}`;
}

// Route-less grouping folders (e.g. TIL year and month folders)
// have no urlPath of their own, so they cannot self-identify as an ancestor of
// the active page by prefix-matching. Walk the subtree to find the active leaf.
function subtreeContainsActivePath(
  node: FolderTreeNode,
  normalizedActiveSegment: string,
  language: string,
  defaultLanguage: string,
): boolean {
  const localizedPath = toLocalizedPath(
    node.urlPath,
    language,
    defaultLanguage,
  );
  if (localizedPath) {
    const normalizedNodePath = normalizePath(localizedPath);
    if (
      normalizedActiveSegment === normalizedNodePath ||
      normalizedActiveSegment.startsWith(`${normalizedNodePath}/`)
    ) {
      return true;
    }
  }
  return (
    node.children?.some((child) =>
      subtreeContainsActivePath(
        child,
        normalizedActiveSegment,
        language,
        defaultLanguage,
      ),
    ) ?? false
  );
}

function TreeItem({
  node,
  activeSegment,
  language,
  defaultLanguage,
}: {
  node: FolderTreeNode;
  activeSegment: string;
  language: string;
  defaultLanguage: string;
}) {
  const localizedPath = toLocalizedPath(
    node.urlPath,
    language,
    defaultLanguage,
  );
  const normalizedActiveSegment = normalizePath(activeSegment);
  const normalizedNodePath = localizedPath ? normalizePath(localizedPath) : "";
  const folderChildrenId = useId();
  const isParentOfActive = normalizedNodePath
    ? normalizedActiveSegment === normalizedNodePath ||
      normalizedActiveSegment.startsWith(`${normalizedNodePath}/`) ||
      (node.type === "folder" &&
        subtreeContainsActivePath(
          node,
          normalizedActiveSegment,
          language,
          defaultLanguage,
        ))
    : false;
  const [isOpen, setIsOpen] = useState(
    () =>
      isParentOfActive ||
      normalizedActiveSegment === normalizedNodePath ||
      (node.type === "folder" &&
        subtreeContainsActivePath(
          node,
          normalizedActiveSegment,
          language,
          defaultLanguage,
        )),
  );

  if (node.type === "folder") {
    const isDirectActive =
      normalizedNodePath.length > 0 &&
      normalizedActiveSegment === normalizedNodePath;
    return (
      <div className="flex flex-col gap-1 w-full group/folder text-[13px]">
        <div className="flex items-center gap-1">
          {/* Toggle Button */}
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsOpen(!isOpen);
            }}
            type="button"
            aria-expanded={isOpen}
            aria-controls={folderChildrenId}
            aria-label={
              language === "ko"
                ? `${node.name} 폴더 ${isOpen ? "접기" : "펼치기"}`
                : `${isOpen ? "Collapse" : "Expand"} ${node.name} folder`
            }
            className="hit-area-standard shrink-0 cursor-pointer rounded-md p-1 text-muted-foreground transition-colors hover:bg-panel hover:text-primary-strong focus-visible:ring-2 focus-visible:ring-primary focus:outline-hidden"
          >
            {isOpen ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" />
            )}
          </button>

          {/* Grouping folder (no route of its own): the row just toggles. */}
          {!localizedPath ? (
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              aria-expanded={isOpen}
              aria-controls={folderChildrenId}
              className="hit-area-standard flex-1 justify-start gap-2 rounded-lg px-2 py-1.5 text-left font-medium text-foreground/72 transition-all hover:bg-panel hover:text-foreground focus-ring"
            >
              <Folder className="w-3.5 h-3.5 text-muted-foreground/50" />
              <span className="truncate">{node.name}</span>
            </button>
          ) : (
            <Link
              href={localizedPath}
              prefetch={false}
              aria-current={isDirectActive ? "page" : undefined}
              className={`hit-area-standard flex-1 justify-start gap-2 rounded-lg px-2 py-1.5 transition-all group/link focus-ring ${
                isDirectActive
                  ? "bg-primary/10 text-primary-strong font-bold"
                  : isParentOfActive
                    ? "text-primary-strong font-semibold"
                    : "font-medium text-foreground/72 hover:bg-panel hover:text-foreground"
              }`}
            >
              <Folder
                className={`w-3.5 h-3.5 ${
                  isParentOfActive
                    ? "text-primary-strong"
                    : "text-muted-foreground/50"
                }`}
              />
              <span className="truncate">{node.name}</span>
            </Link>
          )}
        </div>
        <div
          id={folderChildrenId}
          role="group"
          hidden={!isOpen}
          className={`${isOpen ? "flex" : "hidden"} pl-4 flex-col gap-1 border-l border-border/50 ml-3.5 mt-1 py-1`}
        >
          {(node.children ?? []).map((child) => (
            <TreeItem
              key={child.urlPath || child.slug}
              node={child}
              activeSegment={activeSegment}
              language={language}
              defaultLanguage={defaultLanguage}
            />
          ))}
        </div>
      </div>
    );
  }

  const isActive =
    normalizedNodePath.length > 0 &&
    normalizedActiveSegment === normalizedNodePath;

  return (
    <Link
      href={localizedPath || "#"}
      prefetch={false}
      aria-current={isActive ? "page" : undefined}
      className={`hit-area-standard ml-[26px] w-full justify-start gap-2 rounded-lg px-2 py-1.5 text-[13px] transition-all group/file focus-ring ${
        isActive
          ? "bg-primary/10 text-primary-strong font-bold"
          : "font-medium text-foreground/72 hover:bg-panel hover:text-foreground"
      }`}
    >
      <FileText
        className={`w-3.5 h-3.5 shrink-0 ${
          isActive ? "text-primary-strong opacity-100" : "opacity-40"
        }`}
      />
      <span className="truncate" lang={node.lang}>
        {node.title || node.name}
      </span>
    </Link>
  );
}

interface SidebarNavProps {
  tree: Record<string, FolderTreeNode[]>;
  presentation?: "default" | "technical-reader";
}

export function SidebarNav({
  tree,
  presentation = "default",
}: SidebarNavProps) {
  const pathname = usePathname();
  const { defaultLanguage, supportedLanguages } = useLanguage();
  const { isNavOpen, toggleNav, closeAll } = useMobileMenu();
  const [mounted, setMounted] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const previousPathname = useRef(pathname);

  // Hydration guard: setMounted fires once after mount to prevent SSR/client mismatch
  // on the mobile overlay render. A single synchronous setState here is intentional.
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || !isNavOpen) return;
    const selector = "a[href], button:not([disabled])";
    const frame = window.requestAnimationFrame(() => {
      if (
        dialogRef.current &&
        window.getComputedStyle(dialogRef.current).display === "none"
      )
        return;
      (
        dialogRef.current?.querySelector<HTMLElement>(selector) ??
        dialogRef.current
      )?.focus();
    });
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        dialogRef.current &&
        window.getComputedStyle(dialogRef.current).display === "none"
      )
        return;
      if (event.key === "Escape") {
        event.preventDefault();
        closeAll();
        triggerRef.current?.focus();
        return;
      }
      if (event.key !== "Tab") return;
      const controls = Array.from(
        dialogRef.current?.querySelectorAll<HTMLElement>(selector) ?? [],
      ).filter(
        (control) => !control.closest("[hidden]") && control.tabIndex >= 0,
      );
      if (!controls.length) {
        event.preventDefault();
        dialogRef.current?.focus();
        return;
      }
      const first = controls[0];
      const last = controls.at(-1)!;
      if (
        event.shiftKey &&
        (document.activeElement === first ||
          document.activeElement === dialogRef.current)
      ) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    const onResize = () => {
      if (
        dialogRef.current &&
        window.getComputedStyle(dialogRef.current).display === "none"
      )
        closeAll();
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
    };
  }, [mounted, isNavOpen, closeAll]);

  useEffect(() => {
    if (previousPathname.current !== pathname) {
      previousPathname.current = pathname;
      if (isNavOpen) closeAll();
    }
  }, [pathname, isNavOpen, closeAll]);

  if (!pathname || pathname === "/") return null;

  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) return null;

  const hasLanguagePrefix = supportedLanguages.includes(
    segments[0] as (typeof supportedLanguages)[number],
  );
  const section = hasLanguagePrefix ? segments[1] : segments[0];
  if (!section) return null;

  const sectionTree = tree[section];
  if (!sectionTree) return null;
  const treeLanguage = sectionTree[0]?.lang;
  const inferredLanguage =
    treeLanguage &&
    supportedLanguages.includes(
      treeLanguage as (typeof supportedLanguages)[number],
    )
      ? treeLanguage
      : hasLanguagePrefix
        ? (segments[0] as string)
        : defaultLanguage;
  const isTechnicalReader = presentation === "technical-reader";

  const SidebarContent = (
    <div
      className={
        isTechnicalReader
          ? "group flex h-full min-h-0 w-full flex-col overflow-hidden border-t border-border/80"
          : "shell-rail group flex h-full min-h-0 w-full flex-col overflow-hidden rounded-lg"
      }
      data-navigation-presentation={presentation}
    >
      {isTechnicalReader ? (
        <div className="px-3 pb-4 pt-5">
          <p className="font-display text-base font-semibold text-foreground">
            {inferredLanguage === "ko" ? "기술 노트" : "Technical notes"}
          </p>
          <div aria-hidden="true" className="mt-4 h-px bg-border/70" />
        </div>
      ) : (
        <div className="p-5 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="shrink-0 font-mono text-xs font-semibold text-muted-foreground">
              Browse
            </span>
            <div aria-hidden="true" className="h-px flex-1 bg-border/70" />
            <span className="notebook-chip max-w-32 shrink-0 truncate">
              {section.replace(/-/g, " ")}
            </span>
          </div>
          <div aria-hidden="true" className="mt-3 h-px bg-border/50" />
        </div>
      )}

      <div
        className={`scrollbar-thin scrollbar-track-transparent group-hover:scrollbar-thumb-primary/20 flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto scrollbar-thumb-border ${
          isTechnicalReader ? "px-0 py-2" : "p-4"
        }`}
      >
        <div className="mb-8 flex flex-col gap-1.5 pb-8">
          {!isTechnicalReader ? (
            <div className="mb-2 flex items-center gap-2.5 px-3">
              <span className="shrink-0 font-mono text-xs font-semibold text-muted-foreground">
                {inferredLanguage === "ko" ? "탐색" : "Navigation"}
              </span>
              <div aria-hidden="true" className="h-px flex-1 bg-border/50" />
            </div>
          ) : null}
          {sectionTree.map((node) => (
            <TreeItem
              key={node.urlPath || node.slug}
              node={node}
              activeSegment={pathname || ""}
              language={inferredLanguage}
              defaultLanguage={defaultLanguage}
            />
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={toggleNav}
        aria-expanded={isNavOpen}
        aria-controls={
          isNavOpen ? "section-navigation-mobile-dialog" : undefined
        }
        className="hit-area-standard inline-flex items-center rounded-md border border-border px-3 py-2 text-sm focus-ring lg:hidden"
      >
        {inferredLanguage === "ko" ? "섹션 탐색" : "Section navigation"}
      </button>
      {/* Desktop Sidebar */}
      <nav
        aria-label={
          inferredLanguage === "ko" ? "섹션 탐색" : "Section Navigation"
        }
        className="sticky top-(--header-height) hidden h-[calc(100vh-var(--header-height))] w-full shrink-0 overflow-hidden pb-8 lg:block"
      >
        {SidebarContent}
      </nav>

      {/* Mobile Sidebar */}
      {mounted && (
        <AnimatePresence>
          {isNavOpen && (
            <>
              <motion.div
                key="nav-overlay"
                variants={overlayVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                onClick={() => {
                  closeAll();
                  triggerRef.current?.focus();
                }}
                aria-hidden="true"
                className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm lg:hidden"
              />
              <motion.aside
                ref={dialogRef}
                onClick={(event) => {
                  if (
                    event.target instanceof Element &&
                    event.target.closest("a[href]")
                  )
                    closeAll();
                }}
                id="section-navigation-mobile-dialog"
                role="dialog"
                aria-modal="true"
                aria-label={
                  inferredLanguage === "ko" ? "섹션 탐색" : "Section navigation"
                }
                tabIndex={-1}
                key="nav-panel"
                variants={slideFromLeftVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="fixed inset-y-0 left-0 z-50 h-dvh w-[82vw] max-w-sm overflow-hidden px-4 pb-4 pt-20 lg:hidden"
              >
                {SidebarContent}
              </motion.aside>
            </>
          )}
        </AnimatePresence>
      )}
    </>
  );
}
