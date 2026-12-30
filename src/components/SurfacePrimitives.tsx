import React from "react";
import { AppLink } from "@buenhyden/design-system";
import { cn } from "@buenhyden/design-system/core/cn";

/**
 * Local surface & chip adapters bridging gaps tracked upstream in `buenhyden/hy.design-system`:
 * - `SurfacePanel`: replace when `SurfacePanel` / `CompanionPanel` ships (buenhyden/hy.design-system#226, #228)
 * - `MetaChip` & `LinkChip`: replace when `MetaChip` / `LinkChip` ship (buenhyden/hy.design-system#227, #229)
 */

const PANEL_PADDING = {
  sm: "p-3 sm:p-4",
  md: "p-4 sm:p-5",
  lg: "p-5 sm:p-7",
} as const;

const PANEL_RADIUS = {
  xl: "rounded-xl",
  "2xl": "rounded-2xl",
} as const;

export interface SurfacePanelProps extends React.HTMLAttributes<HTMLElement> {
  as?: "div" | "section";
  padding?: keyof typeof PANEL_PADDING;
  radius?: keyof typeof PANEL_RADIUS;
}

export function SurfacePanel({
  as: Tag = "div",
  padding = "md",
  radius = "2xl",
  className,
  ...props
}: SurfacePanelProps) {
  return (
    <Tag
      {...props}
      className={cn(
        PANEL_RADIUS[radius],
        "border border-rim bg-canvas-subtle/50",
        PANEL_PADDING[padding],
        className,
      )}
    />
  );
}

const META_CHIP_VARIANTS = {
  tech: "rounded-md border border-rim bg-surface px-2.5 py-1 font-mono text-xs text-ink-secondary",
  overlay:
    "rounded-full border border-rim bg-surface px-2.5 py-1 font-mono text-xs text-ink tabular-nums",
} as const;

export function MetaChip({
  as: Tag = "span",
  variant = "tech",
  className,
  children,
}: {
  as?: "span" | "li";
  variant?: keyof typeof META_CHIP_VARIANTS;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Tag className={cn(META_CHIP_VARIANTS[variant], className)}>{children}</Tag>
  );
}

export function LinkChip({
  href,
  prefetch,
  categoryTone,
  pill = false,
  className,
  children,
}: {
  href: string;
  prefetch?: boolean;
  categoryTone?: string;
  pill?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <AppLink
      href={href}
      prefetch={prefetch}
      data-category={categoryTone}
      className={cn(
        "inline-flex min-h-9 items-center gap-1.5 border border-rim text-xs transition-colors pointer-coarse:min-h-11",
        pill
          ? "rounded-full bg-surface px-3.5 py-1.5 font-medium text-ink"
          : "rounded-lg bg-canvas-subtle/60 px-3 py-1 text-ink-secondary hover:text-ink",
        categoryTone ? "hover:border-category" : "hover:border-accent",
        className,
      )}
    >
      {children}
    </AppLink>
  );
}
