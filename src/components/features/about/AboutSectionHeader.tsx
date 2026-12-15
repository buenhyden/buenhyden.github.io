import type { ReactNode } from "react";

export interface AboutSectionHeaderProps {
  badge?: string;
  icon?: ReactNode;
  title: string;
  description?: string;
  meta?: string;
}

export function AboutSectionHeader({
  badge = undefined,
  icon = undefined,
  title,
  description,
  meta,
}: AboutSectionHeaderProps) {
  return (
    <header className="space-y-2">
      {badge || icon || meta ? (
        <p className="type-meta flex flex-wrap items-center gap-x-2 gap-y-1 text-foreground/62">
          {icon ? (
            <span
              aria-hidden="true"
              className="inline-flex h-4 w-4 items-center justify-center"
            >
              {icon}
            </span>
          ) : null}
          {badge ? (
            <span className="font-semibold text-foreground/76">{badge}</span>
          ) : null}
          {badge && meta ? <span aria-hidden="true">·</span> : null}
          {meta ? <span>{meta}</span> : null}
        </p>
      ) : null}

      <div className="space-y-1 pt-1">
        <h2 className="font-display text-2xl font-semibold leading-tight text-foreground">
          {title}
        </h2>
        {description ? (
          <p className="max-w-3xl text-sm leading-6 text-foreground/62">
            {description}
          </p>
        ) : null}
      </div>
    </header>
  );
}
