import { beforeAll, describe, expect, it } from "vitest";
import {
  openSearchIndex,
  SEARCH_SYNONYMS,
  searchSite,
  type SiteSearch,
} from "@/lib/client-search";
import { buildStaticSearchIndex, loadAllContent } from "@/lib/content-loader";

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
  "project:barrier-free-smart-exhibition",
];
const INCIDENT = ["project:incident-response-process", "skill:observability"];
const GENOME = ["project:krgdb-genomic-database"];
const KUBERNETES = [
  "project:hy-home-k8s",
  "project:avatar-sign-language-saas",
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
  ["spaces", "수어 번역", ["project:avatar-sign-language-saas"]],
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
  let all: SiteSearch[];

  beforeAll(async () => {
    const { ko, en } = await loadAllContent();
    all = [ko, en].map((bundle) =>
      openSearchIndex(buildStaticSearchIndex(bundle), bundle.locale)!,
    );
    const index = buildStaticSearchIndex(ko);
    // The answers were chosen on this day, so later posts do not change them.
    index.documents = index.documents.filter(
      ({ date }) => (date ?? "") < "2026-12-27",
    );
    search = openSearchIndex(index, "ko")!;
  });

  it.each(JUDGED)("%s: finds %s", (kind, query, good) => {
    const { matches, similar } = searchSite(search, query);
    const top = matches.slice(0, 3).map(({ item }) => item.id);
    expect(top.some((id) => good.includes(id))).toBe(true);
    expect(similar.length > 0).toBe(
      !["as written", "particle"].includes(kind) && query !== "수어 번역",
    );
  });

  it.each(SEARCH_SYNONYMS.map((words) => [words]))(
    "finds something for each of %j in both languages",
    (words) => {
      for (const site of all) {
        for (const word of words) {
          expect(searchSite(site, word).matches, word).not.toEqual([]);
        }
      }
    },
  );

  it.each(UNKNOWN)("finds nothing for %s", (query) => {
    expect(searchSite(search, query).matches).toEqual([]);
  });
});
