import type { ReactNode } from "react";

export type BlogLayoutPresentation = "index" | "essay-reader" | "til-reader";

/**
 * Blog-family surfaces stay in one document flow while preserving their
 * different reading postures: a warm essay plane and a compact TIL ledger.
 * The essay plane is a tonal field, not a bordered box: side hairlines read
 * as a card and doubled the inset on narrow screens.
 */
export function BlogLayout({
  children,
  presentation = "index",
}: {
  children: ReactNode;
  presentation?: BlogLayoutPresentation;
}) {
  const isEssayReader = presentation === "essay-reader";
  const isTilReader = presentation === "til-reader";
  const planeClassName = isEssayReader
    ? "reading-surface mx-auto w-full min-w-0 border-x-0 px-4 py-8 sm:max-w-[54rem] sm:px-10 sm:py-12 md:px-16 md:py-16"
    : "layout-reading-column";
  const readerPlane = isEssayReader ? "warm" : isTilReader ? "ledger" : "index";

  return (
    <div
      className="layout-frame"
      data-blog-layout
      data-layout-frame="blog"
      data-reader-presentation={presentation}
    >
      <div className="grid grid-cols-1">
        <div className={planeClassName} data-reader-plane={readerPlane}>
          {children}
        </div>
      </div>
    </div>
  );
}
