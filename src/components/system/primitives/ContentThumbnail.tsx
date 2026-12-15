"use client";

import { cn } from "@/lib/utils";
import type { ResolvedThumbnail } from "@/lib/content/resolve-thumbnail";
import type { ThumbnailPresentation } from "@/lib/content/thumbnail-presentation";
import Image from "next/image";
import * as React from "react";

type TestDataAttributes = { [key: `data-${string}`]: string | undefined };
type ContentThumbnailProps = TestDataAttributes & {
  thumbnail: ResolvedThumbnail | null;
  presentation: ThumbnailPresentation;
  priority?: boolean;
  className?: string;
};

export function ContentThumbnail({
  thumbnail,
  ...props
}: ContentThumbnailProps) {
  if (!thumbnail) return null;
  return (
    <InspectedThumbnail
      key={[
        thumbnail.src,
        thumbnail.width,
        thumbnail.height,
        thumbnail.alt,
        thumbnail.semanticRole,
      ].join("|")}
      thumbnail={thumbnail}
      {...props}
    />
  );
}

function InspectedThumbnail({
  thumbnail,
  presentation,
  priority,
  className,
  ...dataAttributes
}: ContentThumbnailProps & { thumbnail: ResolvedThumbnail }) {
  const [failed, setFailed] = React.useState(false);
  if (failed) return null;
  return (
    <div
      {...dataAttributes}
      data-thumbnail-slot={presentation.slot}
      className={cn(
        "content-thumbnail",
        `content-thumbnail-slot-${presentation.slot}`,
        className,
      )}
      style={{
        height: "auto",
        aspectRatio: `${thumbnail.width} / ${thumbnail.height}`,
      }}
    >
      <Image
        src={thumbnail.src}
        alt={thumbnail.alt}
        aria-hidden={
          thumbnail.semanticRole === "decorative" ? "true" : undefined
        }
        width={thumbnail.width}
        height={thumbnail.height}
        priority={priority}
        className="h-auto w-full object-contain"
        onError={() => setFailed(true)}
      />
    </div>
  );
}
