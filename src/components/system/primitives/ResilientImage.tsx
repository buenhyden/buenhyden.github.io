"use client";

import { cn } from "@/lib/utils";
import Image, { type ImageProps } from "next/image";
import * as React from "react";

type ResilientImageProps = ImageProps & {
  fallbackLabel: string;
  fallbackClassName?: string;
  collapseOnError?: boolean;
};

export function ResilientImage({
  alt,
  fallbackLabel,
  fallbackClassName,
  collapseOnError,
  onError,
  ...imageProps
}: ResilientImageProps) {
  const [failedSource, setFailedSource] = React.useState<
    ImageProps["src"] | null
  >(null);
  const failed = Object.is(failedSource, imageProps.src);
  const shouldCollapseOnError = collapseOnError ?? alt.trim().length === 0;

  if (failed) {
    if (shouldCollapseOnError) return null;

    const accessibleLabel = alt.trim()
      ? `${fallbackLabel}: ${alt}`
      : fallbackLabel;

    return (
      <span
        role="img"
        aria-label={accessibleLabel}
        data-recovery-state="missing-media"
        className={cn(
          "notebook-image-fallback flex h-full w-full min-w-0 items-center justify-center px-3 py-4 text-center text-xs leading-5 text-foreground/72 [overflow-wrap:anywhere]",
          fallbackClassName,
        )}
      >
        <span aria-hidden="true">{fallbackLabel}</span>
      </span>
    );
  }

  return (
    <Image
      {...imageProps}
      alt={alt}
      onError={(event) => {
        try {
          onError?.(event);
        } finally {
          setFailedSource(imageProps.src);
        }
      }}
    />
  );
}
