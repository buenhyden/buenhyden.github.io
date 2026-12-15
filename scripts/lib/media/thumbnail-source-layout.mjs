// Frozen retired source names identify finite cleanup targets only, never current art.
export const LEGACY_THUMBNAIL_SOURCES = Object.freeze([
  "area/algorithmic-foundations.png",
  "area/architecture-organization.png",
  "area/artificial-intelligence.png",
  "area/data-management.png",
  "area/graphics-interactive-techniques.png",
  "area/human-computer-interaction.png",
  "area/mathematical-statistical-foundations.png",
  "area/networking-communication.png",
  "area/operating-systems.png",
  "area/parallel-distributed-computing.png",
  "area/programming-language-foundations.png",
  "area/quantum-computing.png",
  "area/robotics.png",
  "area/security.png",
  "area/society-ethics-profession.png",
  "area/software-development-fundamentals.png",
  "area/software-engineering.png",
  "area/specialized-platform-development.png",
  "area/systems-fundamentals.png",
  "form/essay.png",
  "form/note.png",
  "form/reference.png",
  "form/report.png",
  "form/review.png",
  "form/tutorial.png",
  "global/default.png",
  "section/blog.png",
  "section/posts.png",
  "section/til.png",
]);

export function retiredThumbnailPublicPaths() {
  return LEGACY_THUMBNAIL_SOURCES.flatMap((source) =>
    ["thumbnails", "images/thumbnails"].flatMap((prefix) =>
      ["", "catalogue/"].flatMap((family) =>
        ["png", "webp", "avif"].map(
          (extension) =>
            `${prefix}/${family}${source.slice(0, -4)}.${extension}`,
        ),
      ),
    ),
  );
}
