"use client";

import React from "react";
import { ArchiveCard } from "@buenhyden/design-system";
import type { LoadedProject, LocaleCode } from "@/lib/content-loader";

/** The card of a project in every list. */
export function ProjectCard({
  locale,
  project,
  titleAs,
  stackCount = 0,
}: {
  locale: LocaleCode;
  project: Pick<
    LoadedProject,
    "slug" | "title" | "description" | "domain" | "period" | "stack"
  >;
  titleAs?: "h2" | "h3";
  /** How many names of the stack the card shows. */
  stackCount?: number;
}) {
  const stack = project.stack.slice(0, stackCount);
  return (
    <ArchiveCard.Root>
      <ArchiveCard.Body className="flex flex-col">
        <ArchiveCard.Header>
          <span className="font-semibold text-ink-secondary">
            {project.domain}
          </span>
          <span className="tabular-nums">{project.period}</span>
        </ArchiveCard.Header>
        <ArchiveCard.Title
          as={titleAs}
          href={`/${locale}/pages/projects/${project.slug}/`}
          className="text-lg"
        >
          {project.title}
        </ArchiveCard.Title>
        {/* `ArchiveCard.Excerpt` cuts the text after two lines. */}
        <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
          {project.description}
        </p>
        {stack.length > 0 && (
          <ArchiveCard.Metrics className="mt-auto pt-4 font-mono">
            {stack.map((name) => (
              <span key={name}>{name}</span>
            ))}
          </ArchiveCard.Metrics>
        )}
      </ArchiveCard.Body>
    </ArchiveCard.Root>
  );
}
