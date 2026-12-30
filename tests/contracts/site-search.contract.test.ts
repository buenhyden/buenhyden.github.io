import { beforeAll, describe, expect, it } from "vitest";
import {
  openSearchIndex,
  searchSite,
  type SiteSearch,
} from "@/lib/client-search";
import { buildStaticSearchIndex, loadAllContent } from "@/lib/content-loader";
import { groupByEndYear } from "@/lib/period";

const SQL = ["entry:sql-index-design"];
const HTTP = ["entry:http-idempotency-and-retries"];
const MEMORY = [
  "entry:agent-memory-boundaries",
  "entry:agent-memory-retrieval",
];
const MONITORING = ["project:multi-cloud-observability"];
const PROMETHEUS = [
  ...MONITORING,
  "skill:observability",
  "project:accessible-exhibition-guide",
];
const INCIDENT = ["project:incident-response-process", "skill:observability"];
const GENOME = ["project:genomic-variant-analysis"];
const KUBERNETES = [
  "project:hy-home-k8s",
  "project:accessibility-translation-saas",
  "skill:infra-and-platform",
];

/** Queries with the documents that a person chose for them (SPEC-0014). One must be in the first three. */
const JUDGED: [kind: string, query: string, good: string[]][] = [
  ["as written", "멱등성", HTTP],
  ["as written", "인덱스", SQL],
  ["as written", "장애 대응", INCIDENT],
  ["as written", "prometheus", PROMETHEUS],
  ["as written", "에이전트 메모리", MEMORY],
  ["particle", "인덱스를", SQL],
  ["particle", "타임아웃에서는", HTTP],
  ["particle", "유전체의", GENOME],
  ["particle", "모니터링으로", MONITORING],
  ["particle", "채점기마다", ["entry:llm-evaluation-graders-regression"]],
  ["spaces", "에이전트메모리", MEMORY],
  ["spaces", "장애대응", INCIDENT],
  ["spaces", "접근성번역", ["project:accessibility-translation-saas"]],
  [
    "spaces",
    "홈인프라",
    ["project:hy-home-docker", "experience:home-infrastructure-gitops"],
  ],
  ["typo", "kuberntes", KUBERNETES],
  ["typo", "promethues", PROMETHEUS],
  ["typo", "인댁스", SQL],
  ["typo", "모니터닝", MONITORING],
  ["not finished", "인덱ㅅ", SQL],
  ["not finished", "모니털", MONITORING],
  ["not finished", "유전ㅊ", GENOME],
  ["initials", "ㅇㄷㅅ", SQL],
  ["initials", "ㅁㄴㅌㄹ", MONITORING],
  ["synonym", "쿠버네티스", KUBERNETES],
  [
    "synonym",
    "도커",
    [
      "project:hy-home-docker",
      "project:hy-home-k8s",
      "skill:infra-and-platform",
    ],
  ],
  ["synonym", "transaction", ["entry:transaction-boundaries"]],
  ["synonym", "schema", ["entry:schema-evolution-compatibility"]],
];
const UNKNOWN = [
  "블록체인",
  "zzqxjv",
  "부동산",
  "축구",
  "환율",
  "kotlin",
  "요리법",
];

describe("search over the published content", () => {
  let search: SiteSearch;

  beforeAll(async () => {
    const { ko } = await loadAllContent();
    const index = buildStaticSearchIndex(ko);
    // The answers were chosen on this day, so posts dated later do not change them.
    index.documents = index.documents.filter(
      ({ date }) => (date ?? "") < "2026-12-27",
    );
    search = openSearchIndex(index, "ko")!;
  });

  it.each(JUDGED)("%s: finds %s", (_kind, query, good) => {
    const top = searchSite(search, query)
      .matches.slice(0, 3)
      .map(({ item }) => item.id);
    expect(top.some((id) => good.includes(id))).toBe(true);
  });

  // An edit may add the word itself to a page, but nothing similar may appear.
  it.each(UNKNOWN)("does not guess at %s", (query) => {
    expect(searchSite(search, query).similar).toEqual([]);
  });
});

it("leads every career result to a year of the career page", async () => {
  for (const { experiences } of Object.values(await loadAllContent())) {
    const years = groupByEndYear(experiences).map(({ id }) => id);
    expect(experiences.length).toBeGreaterThan(0);
    for (const { href } of experiences)
      expect(years).toContain(href.split("#")[1]);
  }
});
