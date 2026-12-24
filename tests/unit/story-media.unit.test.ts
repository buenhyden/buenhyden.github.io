import fs from "node:fs";
import { expect, it } from "vitest";
import media from "@/generated/story-manifest.json";

const DIR = "public/images/parallax/story";

it("the story manifest and its folder name the same pictures", () => {
  const named = new Set(
    Object.values(media)
      .flatMap(({ day, night }) => [day, night])
      .flatMap(({ src, webpSrcSet, avifSrcSet }) =>
        `${src} 0w, ${webpSrcSet}, ${avifSrcSet}`
          .split(", ")
          .map((item) => item.split(" ")[0].replace(/^.*\//, "")),
      ),
  );
  expect([...named].sort()).toEqual(fs.readdirSync(DIR).sort());
  // Only converted pictures may be public: the lossless originals are PNG files of 3840px.
  expect([...named].every((file) => /-\d+w\.(?:avif|webp)$/.test(file))).toBe(
    true,
  );
});
