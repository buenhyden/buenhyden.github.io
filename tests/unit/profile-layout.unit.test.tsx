// @vitest-environment happy-dom
import React from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AboutView,
  ExperiencesView,
  ProjectsHubView,
  SkillsHubView,
} from "@/components/ProfileViews";
import { enDictionary } from "@/i18n/en";
import { koDictionary } from "@/i18n/ko";
import { byLatestEnd, endYear, groupByEndYear } from "@/lib/period";

const { about, archive } = koDictionary;
const common = { locale: "ko", dict: koDictionary, manifest: {} } as const;
beforeEach(() => window.history.replaceState(null, "", "/"));
afterEach(cleanup);

describe("the menus of a profile page", () => {
  // The header, the profile menu and the footer stand on one page, and a screen reader lists them by name.
  it.each([koDictionary, enDictionary])("have different names", (dict) => {
    const names = [
      dict.nav.primaryLabel,
      dict.nav.aboutSectionHeading,
      dict.footer.sitemapArchiveHeading,
      dict.footer.sitemapAboutHeading,
    ];
    expect(new Set(names).size).toBe(names.length);
  });
});

describe("endYear", () => {
  it("gives the year in which the work ended, or `present`", () => {
    expect(endYear("2018.05–2024.09")).toBe("2024");
    expect(endYear("2024.10–현재")).toBe("present");
    expect(endYear("2024.10–Present")).toBe("present");
    expect(endYear("2017.08")).toBe("2017");
    expect(endYear("2020.01-2022.05")).toBe("2022");
  });

  it("orders the running periods first, then by the end, then by the start", () => {
    expect(
      [
        "2015.03–2017.02",
        "2014.01–2017.03",
        "2016.01–2017.03",
        "2019.01–현재",
        "2020.01–2021.12",
      ].sort(byLatestEnd),
    ).toEqual([
      "2019.01–현재",
      "2020.01–2021.12",
      "2016.01–2017.03",
      "2014.01–2017.03",
      "2015.03–2017.02",
    ]);
  });
});

describe("the career", () => {
  const job = (
    id: string,
    track: string,
    workingPeriod: string,
    more = {},
  ) => ({
    id,
    track,
    workingPeriod,
    company: `기관 ${id}`,
    designation: `직책 ${id}`,
    responsibilities: [`한 일 ${id}`],
    backlinks: { projects: [], skills: [] },
    ...more,
  });
  const jobs = [
    job("a", "career", "2018.05–2024.09", {
      summary: "운영자가 쓴 요약",
      backlinks: {
        projects: [
          { slug: "p", title: "프로젝트 p", href: "/ko/pages/projects/p/" },
        ],
        skills: [{ slug: "s", title: "역량 s", href: "/ko/pages/skills/s/" }],
      },
    }),
    job("b", "career", "2014.01–2017.03"),
    job("c", "personal", "2024.10–현재"),
    job("d", "study", "2017.08–2017.12"),
  ];
  const open = (search = "") => {
    window.history.replaceState(null, "", `/${search}`);
    render(
      <ExperiencesView
        {...common}
        page={{ title: "경력", description: "" } as never}
        experiences={jobs as never}
      />,
    );
  };
  const years = () =>
    screen.queryAllByRole("heading", { level: 2 }).map((h) => h.textContent);

  it("groups by the year of the end, the running work first", () => {
    expect(
      groupByEndYear(jobs).map(({ year, items }) => [
        year,
        items.map((item) => item.id).join(""),
      ]),
    ).toEqual([
      ["present", "c"],
      ["2024", "a"],
      ["2017", "db"],
    ]);
    expect(groupByEndYear([])).toEqual([]);
  });

  it("changes the years, the counts and the jump list with the track", () => {
    open();
    expect(years()).toEqual([about.present, "2024", "2017"]);
    const jump = () =>
      [...document.querySelectorAll('details a[href^="#year-"]')].map(
        (a) => a.textContent,
      );
    expect(jump()).toEqual([`${about.present} 1`, "2024 1", "2017 2"]);
    expect(
      screen.getByRole("button", { name: `${about.trackAll} 4` }),
    ).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", { name: new RegExp(`^${about.trackCareer}`) }),
    );
    expect(window.location.search).toBe("?track=career");
    expect(years()).toEqual(["2024", "2017"]);
    expect(jump()).toEqual(["2024 1", "2017 1"]);
    expect(screen.getByRole("status").textContent).toContain("2024 · 2017");
    for (const a of document.querySelectorAll('a[href^="#year-"]')) {
      expect(document.querySelector(a.getAttribute("href")!)).toBeTruthy();
    }
  });

  it("opens an unknown track as the whole career", () => {
    open("?track=nothing");
    expect(years()).toHaveLength(3);
  });

  it("shows a summary only where one is written, and names the links", () => {
    open("?track=career");
    const [first, second] = screen.getAllByRole("heading", { level: 3 });
    expect(first.textContent).toBe("기관 a");
    expect(first.previousElementSibling!.textContent).toContain("직책 a");
    expect(first.nextElementSibling!.textContent).toBe("운영자가 쓴 요약");
    expect(second.nextElementSibling!.textContent).toBe("한 일 b");
    const card = within(first.parentElement!);
    expect(
      within(card.getByRole("list", { name: about.careerProjects }))
        .getByRole("link")
        .getAttribute("href"),
    ).toBe("/ko/pages/projects/p/");
    expect(card.getByRole("list", { name: about.careerSkills })).toBeTruthy();
  });
});

describe("the project list", () => {
  const project = (n: number, more = {}) => ({
    slug: `p${n}`,
    title: `프로젝트 ${n}`,
    description: `설명 ${n}`,
    domain: "Backend",
    period: "2020.01–2022.05",
    stack: ["Java"],
    externalLinks: [],
    ...more,
  });
  const projects = [
    project(1, { period: "2024.10–현재", featuredRank: 1 }),
    project(2, { externalLinks: [{}] }),
    project(3, { domain: "Data", stack: ["Kafka"] }),
    ...[4, 5, 6, 7, 8].map((n) => project(n)),
  ];
  const open = (search = "") => {
    window.history.replaceState(null, "", `/${search}`);
    render(<ProjectsHubView {...common} projects={projects as never} />);
  };
  const titles = () =>
    within(document.querySelector<HTMLElement>("#project-results ~ div")!)
      .queryAllByRole("heading")
      .map((h) => h.textContent!.replace("프로젝트 ", ""));

  it("shows six on a page and keeps the page in the address", () => {
    open();
    expect(titles()).toEqual(["1", "2", "3", "4", "5", "6"]);
    fireEvent.click(screen.getByRole("button", { name: /다음/ }));
    expect(titles()).toEqual(["7", "8"]);
    expect(window.location.search).toBe("?page=2");
  });

  it("reads every filter from the address", () => {
    for (const [search, expected] of [
      ["?year=present", ["1"]],
      ["?year=2022&domain=Data", ["3"]],
      ["?visibility=public", ["2"]],
      ["?q=kafka", ["3"]],
      ["?q=%EC%84%A4%EB%AA%85%208", ["8"]],
      ["?page=99", ["7", "8"]],
      ["?domain=foo&year=1999&visibility=foo&page=2", ["7", "8"]],
    ] as const) {
      open(search);
      expect(titles(), search).toEqual(expected);
      cleanup();
    }
  });

  it("goes back to the first page when a filter changes", () => {
    open("?page=2");
    fireEvent.click(screen.getByRole("button", { name: /^2022/ }));
    expect(window.location.search).toBe("?year=2022");
    expect(titles()).toEqual(["2", "3", "4", "5", "6", "7"]);
  });

  it("offers only the years of the projects, the running ones first", () => {
    open();
    const years = within(
      screen.getByRole("group", { name: about.yearLabel }),
    ).getAllByRole("button");
    expect(years.map((b) => b.textContent)).toEqual([
      about.trackAll,
      expect.stringMatching(new RegExp(`^${about.present}`)),
      expect.stringMatching(/^2022/),
    ]);
  });

  it("offers a reset when nothing matches", () => {
    open("?q=없는말");
    screen.getByRole("heading", { level: 2, name: about.projectsEmptyTitle });
    fireEvent.click(screen.getByRole("button", { name: archive.resetFilters }));
    expect(window.location.search).toBe("");
    expect(titles()).toHaveLength(6);
    expect(document.activeElement?.id).toBe("project-results");
  });

  it("follows the text at once, and the address follows too", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      open();
      for (const value of ["k", "ka", "kaf", "kafk", "kafka"])
        fireEvent.change(screen.getByRole("searchbox"), { target: { value } });
      expect(titles()).toEqual(["3"]);
      act(() => vi.advanceTimersByTime(1000));
      expect(window.location.search).toBe("?q=kafka");
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("the skill cards", () => {
  it("count the projects and the entries", () => {
    const skill = {
      slug: "ai",
      code: "AI",
      title: "기술",
      description: "설명",
      tiers: { production: [] },
      backlinks: { projects: [{}, {}], entries: [{}, {}, {}] },
    };
    render(<SkillsHubView {...common} skills={[skill] as never} />);
    const card = screen.getByRole("article");
    expect(
      within(card).getByRole("link", { name: "기술" }).getAttribute("href"),
    ).toBe("/ko/pages/skills/ai/");
    expect(card.textContent).toContain(`${about.evidenceProjects} 2`);
    expect(card.textContent).toContain(`${about.evidenceEntries} 3`);
  });
});

describe("the about page", () => {
  it("lists the work without the studies, the latest first, and links to the career", () => {
    const item = (id: string, track: string, workingPeriod: string) => ({
      id,
      track,
      workingPeriod,
      company: `기관 ${id}`,
      designation: `직책 ${id}`,
      href: `/ko/pages/about/experiences/#${id}`,
    });
    render(
      <AboutView
        {...common}
        page={
          { title: "소개", description: "", rendered: { html: "" } } as never
        }
        emailParts={{ user: "a", domain: "b", tld: "c" }}
        experiences={
          [
            item("a", "career", "2014.01–2017.03"),
            item("b", "career", "2018.05–2024.09"),
            item("home", "personal", "2024.10–현재"),
            item("c", "study", "2015.03–2017.02"),
          ] as never
        }
      />,
    );
    const section = screen.getByRole("region", {
      name: about.turningPointsHeading,
    });
    const rows = within(section).getAllByRole("heading", { level: 3 });
    expect(rows.map((row) => row.parentElement!.textContent)).toEqual([
      expect.stringMatching(/2018\.05–2024\.09.*기관 b.*직책 b/),
      expect.stringContaining("기관 a"),
    ]);
    expect(
      within(section)
        .getByRole("link", { name: about.careerLink })
        .getAttribute("href"),
    ).toBe("/ko/pages/about/experiences/");
  });
});
