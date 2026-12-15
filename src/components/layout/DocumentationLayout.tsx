import type { FolderTreeNode } from "@/lib/posts";
import type { ReactNode } from "react";
import { SidebarNav } from "./SidebarNav";
import { SidebarToc } from "./SidebarToc";

interface DocumentationLayoutProps {
  children: ReactNode;
  tree: Record<string, FolderTreeNode[]>;
  /** Server-rendered index navigation can replace the interactive reader tree. */
  navigation?: ReactNode;
  /** Per-page TOC opt-in (frontmatter `toc`); hidden by default. */
  showToc?: boolean;
  /** Indexes and detail readers share columns but own different rail chrome. */
  presentation?: "index" | "reader";
}

export function DocumentationLayout({
  children,
  tree,
  navigation,
  showToc = false,
  presentation = "index",
}: DocumentationLayoutProps) {
  return (
    <div className="layout-frame" data-layout-frame="documentation">
      <div
        data-documentation-layout
        className={
          showToc
            ? "grid grid-cols-1 gap-8 lg:grid-cols-[var(--sidebar-width)_minmax(0,1fr)] min-[90rem]:grid-cols-[var(--sidebar-width)_minmax(0,1fr)_var(--toc-width)]"
            : "grid grid-cols-1 gap-8 lg:grid-cols-[var(--sidebar-width)_minmax(0,1fr)]"
        }
      >
        {/* Left Sidebar: Navigation Tree */}
        {navigation ?? (
          <SidebarNav
            tree={tree}
            presentation={
              presentation === "reader" ? "technical-reader" : "default"
            }
          />
        )}

        {/* Central Content Column */}
        <div className="w-full min-w-0 lg:col-start-2">{children}</div>

        {/* Right Sidebar: Table of Contents */}
        {showToc ? <SidebarToc /> : null}
      </div>
    </div>
  );
}
