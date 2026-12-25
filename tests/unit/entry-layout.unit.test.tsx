// @vitest-environment happy-dom
import fs from "node:fs";
import React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import Ajv2020 from "ajv/dist/2020";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EntryReaderView } from "@/components/EntryReaderView";
import { koDictionary } from "@/i18n/ko";
import type { LoadedEntry } from "@/lib/content-loader";
import { sameTopicEntries } from "@/lib/streams";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
}));

const stub = (slug: string, topic = "tech") => ({ slug, topic });
const slugs = (items: readonly { slug: string }[]) => items.map((e) => e.slug);

describe("sameTopicEntries", () => {
  const entries = [
    stub("a"),
    stub("day", "daily"),
    stub("p2"),
    stub("b"),
    stub("p1"),
    stub("c"),
  ];
  const series = [{ entries: ["p1", "p2"] }];

  it("gives the two latest of the topic without the entry itself", () => {
    expect(slugs(sameTopicEntries("a", series, entries))).toEqual(["p2", "b"]);
  });

  it("leaves out the other parts of the series of the entry", () => {
    expect(slugs(sameTopicEntries("p1", series, entries))).toEqual(["a", "b"]);
  });

  it("leaves out the parts of every series of the entry", () => {
    const both = [...series, { entries: ["p1", "a"] }];
    expect(slugs(sameTopicEntries("p1", both, entries))).toEqual(["b", "c"]);
  });

  it("gives nothing when the topic has no other entry", () => {
    expect(sameTopicEntries("day", series, entries)).toEqual([]);
  });
});

describe("the entry page", () => {
  afterEach(cleanup);
  const html =
    '<h2 id="one">첫 절</h2><p>하나</p><h2 id="two">둘째 절</h2><p>마지막</p>';
  const open = (more = {}, related: unknown[] = []) =>
    render(
      <EntryReaderView
        locale="ko"
        dict={koDictionary}
        manifest={{}}
        entry={
          {
            slug: "a",
            title: "글",
            description: "소개",
            topic: "learning",
            profile: "study-note",
            date: "2026-12-24",
            tags: [],
            keyPoints: [],
            toc: false,
            comments: false,
            backlinks: { projects: [], skills: [], experiences: [] },
            rendered: {
              html,
              headings: [],
              readingMinutes: 5,
              firstSectionEnd: html.indexOf('<h2 id="two"'),
            },
            ...more,
          } as unknown as LoadedEntry
        }
        streamEntries={[
          { slug: "a", title: "글", topic: "learning", date: "2026-12-24" },
          { slug: "z", title: "앞 글", topic: "learning", date: "2026-12-01" },
        ]}
        series={null}
        related={related as never}
      />,
    );
  const text = () => document.querySelector("article")!.textContent!;

  it("shows the key points and the topic block only when they are written", () => {
    open();
    expect(text()).not.toContain(koDictionary.reader.keyPointsLabel);
    expect(document.querySelectorAll(".ds-prose-article")).toHaveLength(1);
    expect(text()).not.toContain(koDictionary.reader.sameTopicHeading);
  });

  it("puts the key points before the body and the block after the first section", () => {
    open({
      keyPoints: ["요점"],
      topicBlock: {
        kind: "concept",
        label: "개념 상자",
        title: "생각",
        parts: [{ label: "뜻", body: "설명" }],
      },
    });
    const order = [
      koDictionary.reader.keyPointsLabel,
      "요점",
      "첫 절",
      "하나",
      "개념 상자",
      "둘째 절",
      "마지막",
    ];
    const places = order.map((part) => text().indexOf(part));
    expect(places).not.toContain(-1);
    expect(places).toEqual([...places].sort((x, y) => x - y));
  });

  it("keeps every target of the table of contents and the font size with a block", () => {
    open({
      toc: true,
      topicBlock: { kind: "quote", label: "글귀", quote: "문장" },
      rendered: {
        html,
        headings: ["one", "two"].map((id) => ({ id, heading: id, level: 2 })),
        readingMinutes: 5,
        firstSectionEnd: html.indexOf('<h2 id="two"'),
      },
    });
    for (const id of ["one", "two"]) {
      expect(document.querySelectorAll(`#${id}`)).toHaveLength(1);
      expect(document.querySelectorAll(`a[href="#${id}"]`)).toHaveLength(1);
    }
    const sized = document.querySelectorAll(
      "[data-reader-size] .ds-prose-article",
    );
    expect(sized).toHaveLength(2);
  });

  it("lists the entries of the same topic after the previous and next links", () => {
    open({}, [
      {
        slug: "b",
        title: "다른 글",
        description: "",
        topic: "learning",
        date: "2026-12-01",
        tags: [],
        rendered: { readingMinutes: 3 },
        part: "1/2",
      },
    ]);
    const heading = screen.getByRole("heading", {
      name: koDictionary.reader.sameTopicHeading,
    });
    expect(
      screen
        .getByRole("navigation", { name: koDictionary.reader.prevNextLabel })
        .compareDocumentPosition(heading),
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(
      document.querySelector('a[href^="/ko/entries/b/"]')?.getAttribute("href"),
    ).toBe("/ko/entries/b/?from=learning");
    expect(text()).toContain("1/2");
  });
});

describe("the front matter contract", () => {
  const validate = new Ajv2020({ strict: false, discriminator: true }).compile(
    JSON.parse(
      fs.readFileSync("config/schemas/content-entry.schema.json", "utf8"),
    ),
  );
  const accepts = (more: object) =>
    validate({
      type: "content/entry",
      locale: "ko",
      slug: "a",
      title: "글",
      description: "소개",
      date: "2026-12-24",
      draft: false,
      topic: "tech",
      ...more,
    });
  const part = { label: "이름", body: "내용" };

  it("takes entries with or without the new fields", () => {
    expect(accepts({})).toBe(true);
    expect(accepts({ keyPoints: ["하나", "둘", "셋"] })).toBe(true);
    for (const topicBlock of [
      { kind: "quote", label: "글귀", quote: "문장", source: "책" },
      {
        kind: "field-note",
        label: "기록",
        facts: [{ label: "곳", value: "길" }],
      },
      { kind: "concept", label: "개념", title: "제목", parts: [part] },
      {
        kind: "decision",
        label: "결정",
        title: "제목",
        options: [{ ...part, isChosen: true }, part],
        outcome: "결과",
      },
      {
        kind: "before-after",
        label: "비교",
        title: "제목",
        before: part,
        after: part,
      },
      {
        kind: "work",
        label: "작품",
        facts: [{ label: "감독", value: "이름" }],
      },
    ]) {
      expect(accepts({ topicBlock }), topicBlock.kind).toBe(true);
    }
  });

  it("names only the fields of the chosen kind in an error", () => {
    accepts({
      topicBlock: {
        kind: "work",
        label: "작품",
        facts: [{ label: "해", value: 2024 }],
      },
    });
    expect(validate.errors?.map((e) => e.instancePath)).toEqual([
      "/topicBlock/facts/0/value",
    ]);
  });

  it("rejects wrong key points and topic blocks", () => {
    for (const wrong of [
      { keyPoints: [] },
      { keyPoints: ["1", "2", "3", "4"] },
      { keyPoints: ["  "] },
      { topicBlock: { kind: "poem", label: "시" } },
      { topicBlock: { kind: "quote", label: "글귀" } },
      { topicBlock: { kind: "quote", label: "글귀", quote: "문장", extra: 1 } },
      {
        topicBlock: {
          kind: "concept",
          label: "개념",
          title: "제목",
          parts: [],
        },
      },
    ]) {
      expect(accepts(wrong), JSON.stringify(wrong)).toBe(false);
    }
  });
});
