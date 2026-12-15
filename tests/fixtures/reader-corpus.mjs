import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { REPO_ROOT } from "../../scripts/lib/workspace/repository-layout.mjs";
import { loadClassificationDictionary } from "../../scripts/lib/content/classification-dictionary.mjs";

import { selectContent } from "../../scripts/lib/content/content-selection.mjs";
import { readProfileRegistry } from "../../scripts/lib/docs/document-registry.mjs";
import {
  buildContentFrontmatter,
  resolveContentProfile,
  serializeContentDocument,
} from "../../scripts/lib/content/content-profile-materializer.mjs";

export const READER_ROUTES = {
  technical: "/posts/entries/reader-technical/",
  essay: "/blog/reader-essay/",
  essayEn: "/en/blog/reader-essay/",
  til: "/til/2026/10/reader-til/",
  travel: "/blog/reader-travel/",
  travelEn: "/en/blog/reader-travel/",
  place: "/blog/reader-place/",
  placeEn: "/en/blog/reader-place/",
  coordinates: "/blog/reader-coordinates/",
  formerTechnical: "/posts/retired-reader-fixture-tree/reader-technical/",
};
export const READER_TITLES = {
  technical: "Reader fixture: technical notes",
  essay: "Reader fixture: reflective essay",
  til: "Reader fixture: a short learning record",
};

const SOURCE_DESCRIPTION =
  "Synthetic browser reader fixture for layout, keyboard access, typography and rendering checks. This is test data, not an authored publication.";
const CODE =
  "\n\n## Fixture code\n\n```ts\nconst readerFixture = [1, 2, 3];\nconsole.log(readerFixture.map((value) => value * 2));\n```\n";

function assertPlainInput(target) {
  const absolute = path.resolve(target);
  if (
    fs.lstatSync(absolute).isSymbolicLink() ||
    fs.realpathSync(absolute) !== absolute
  ) {
    throw new Error("Reader fixture input or destination is redirected");
  }
  const name = path.basename(absolute);
  if (name.startsWith(".env") || [".git", ".codex", ".claude"].includes(name)) {
    throw new Error("Private files cannot enter a reader fixture");
  }
}

/** Public shell copies and synthetic bodies only; never reads a Vault body. */
export function prepareReaderFixtures({
  repoRoot = REPO_ROOT,
  parent = path.join(repoRoot, "tests/fixtures/.reader-browser-runs"),
} = {}) {
  const canonical = path.resolve(repoRoot, "content");
  const destination = path.resolve(parent);
  if (
    destination === canonical ||
    destination.startsWith(canonical + path.sep)
  ) {
    throw new Error("Reader fixtures cannot write inside canonical content");
  }
  assertPlainInput(canonical);
  assertPlainInput(
    path.join(
      repoRoot,
      "config/content/content-classification-dictionary.json",
    ),
  );
  let ancestor = destination;
  while (!fs.existsSync(ancestor)) ancestor = path.dirname(ancestor);
  assertPlainInput(ancestor);
  assertPlainInput(
    path.join(repoRoot, "config/contracts/document-profile-registry.json"),
  );
  const registry = readProfileRegistry(repoRoot);
  const dictionary = loadClassificationDictionary(repoRoot);
  fs.mkdirSync(destination, { recursive: true });
  const directory = fs.mkdtempSync(path.join(destination, "reader-"));
  const contentRoot = path.join(directory, "content");
  fs.mkdirSync(contentRoot);
  const includedShell = (input) => {
    assertPlainInput(input);
    return selectContent(matter(fs.readFileSync(input, "utf8")).data, {
      profile: "production",
      sourcePath: path.relative(repoRoot, input),
    }).included;
  };
  for (const name of ["pages", "collections"]) {
    const source = path.join(canonical, name);
    assertPlainInput(source);
    fs.mkdirSync(path.join(contentRoot, name));
    for (const bundle of fs.readdirSync(source, { withFileTypes: true })) {
      const directory = path.join(source, bundle.name);
      assertPlainInput(directory);
      if (!bundle.isDirectory())
        throw new Error("Reader shell root requires bundle directories");
      const indexes = ["_index.md", "_index.en.md", "index.md", "index.en.md"]
        .map((file) => path.join(directory, file))
        .filter((file) => fs.existsSync(file));
      if (!indexes.some(includedShell)) continue;
      fs.cpSync(directory, path.join(contentRoot, name, bundle.name), {
        recursive: true,
        filter: (input) => {
          assertPlainInput(input);
          return (
            !fs.statSync(input).isFile() ||
            !input.endsWith(".md") ||
            includedShell(input)
          );
        },
      });
    }
  }
  for (const name of ["_index.md", "_index.en.md"]) {
    assertPlainInput(path.join(canonical, name));
    fs.copyFileSync(path.join(canonical, name), path.join(contentRoot, name));
  }

  const template = (relative) => {
    const file = path.join(repoRoot, "tests/fixtures", relative);
    assertPlainInput(file);
    return matter(fs.readFileSync(file, "utf8"));
  };
  const prose = (content) => {
    const headings = content.match(/^## .+$/gm);
    if (!headings?.length)
      throw new Error("Reader fixture template has no section headings");
    return (
      "Synthetic test data. No private source body or personal experience is reproduced.\n\n" +
      headings
        .map(
          (heading) =>
            `${heading}\n\nThis synthetic paragraph exercises the reader surface, its line length and the flow between a heading and its text. It makes no factual claim about the source note.\n`,
        )
        .join("\n") +
      CODE
    );
  };
  const write = (slug, data, body, language = "ko") => {
    const folder = path.join(contentRoot, "entries", slug);
    fs.mkdirSync(folder, { recursive: true });
    const name = `index${language === "en" ? ".en" : ""}.md`;
    const metadata = {
      ...data,
      title: data.title,
      description: SOURCE_DESCRIPTION,
      status: "active",
      date: "2026-10-23T09:00:00+09:00",
      draft: true,
      slug,
      toc: true,
      comments: false,
    };
    delete metadata.is_example;
    delete metadata.zk_source;
    delete metadata.zk_sources;
    if (metadata.type === "content/til") delete metadata.slug;
    const sourcePath = `content/entries/${slug}/${name}`;
    const family =
      metadata.type === "content/topic"
        ? "content:topic/reference"
        : `${metadata.type.replace("/", ":")}/`;
    const profile = resolveContentProfile({
      registry: {
        profiles: registry.profiles.filter((profile) =>
          profile.id.startsWith(family),
        ),
      },
      targetPath: sourcePath,
      type: metadata.type,
    });
    const frontmatter = buildContentFrontmatter({
      profile,
      input: metadata,
      classification: dictionary,
      sourcePath,
    });
    fs.writeFileSync(
      path.join(folder, name),
      serializeContentDocument({
        data: frontmatter,
        body,
        keyOrder: profile.frontmatter.order,
      }),
    );
  };
  write(
    "reader-technical",
    {
      type: "content/topic",
      title: READER_TITLES.technical,
      content_kind: "reference",
      content_subkind: "concept-reference",
      categories: ["security"],
      tags: ["security"],
      url: "/posts/areas/security/reader-technical/",
    },
    prose(template("post-body.md").content) +
      "\n\n## Fixture table\n\n| Stage | Result |\n| --- | --- |\n| Read | Synthetic input |\n| Render | Visible output |\n" +
      "\n\n## Fixture diagram\n\n```mermaid\nflowchart LR\n  A[Read] --> B[Render]\n```\n" +
      "\n\n## Fixture image\n\n![Synthetic reader image](fixture.png)\n",
    "ko",
  );
  const image = path.join(repoRoot, "images/thumbnails/global/default.png");
  assertPlainInput(image);
  fs.copyFileSync(
    image,
    path.join(contentRoot, "entries/reader-technical/fixture.png"),
  );
  const essay = template("Examples/Blog/essay-reflection-Example.md");
  for (const language of ["ko", "en"]) {
    write(
      "reader-essay",
      {
        ...essay.data,
        title: READER_TITLES.essay,
        url: language === "en" ? READER_ROUTES.essayEn : READER_ROUTES.essay,
      },
      prose(essay.content),
      language,
    );
  }
  const til = template("Examples/TIL/tutorial-how-to-Example.md");
  write(
    "reader-til",
    {
      ...til.data,
      title: READER_TITLES.til,
      tags: ["databases"],
      url: READER_ROUTES.til,
    },
    prose(til.content),
  );
  const travel = template("Examples/Blog/essay-travelogue-Example.md");
  for (const language of ["ko", "en"]) {
    write(
      "reader-travel",
      {
        ...travel.data,
        title: "Reader fixture: a synthetic journey",
        url: language === "en" ? READER_ROUTES.travelEn : READER_ROUTES.travel,
        location: "Synthetic map fixture",
        location_public: true,
        geo: { latitude: 37.5665, longitude: 126.978, zoom: 13 },
      },
      prose(travel.content) + "\n\n> [!info] 웹 빌드 시 지도 렌더링 영역\n",
      language,
    );
  }
  // LOC-01=B: a place name alone, with no opt-in field and no coordinates.
  for (const language of ["ko", "en"]) {
    write(
      "reader-place",
      {
        ...travel.data,
        title: "Reader fixture: a named place without coordinates",
        url: language === "en" ? READER_ROUTES.placeEn : READER_ROUTES.place,
        location: "Synthetic Harbor & Market #2",
      },
      prose(travel.content),
      language,
    );
  }
  // LOC-02=A: coordinates alone, with no place name.
  write(
    "reader-coordinates",
    {
      ...travel.data,
      title: "Reader fixture: coordinates without a place name",
      url: READER_ROUTES.coordinates,
      geo: { latitude: 35.1796, longitude: 129.0756, zoom: 12 },
    },
    prose(travel.content) + "\n\n> [!info] 웹 빌드 시 지도 렌더링 영역\n",
  );
  return { directory, contentRoot };
}
