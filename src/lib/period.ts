const parts = (period: string) => period.split(/[–-]/).map((p) => p.trim());

/** The year in which a period such as `2018.05–2024.09` ended, or `present` while it runs. */
export function endYear(period: string): string {
  return /^\d{4}/.exec(parts(period).at(-1)!)?.[0] ?? "present";
}

/** The `id` of the group in which the career page shows a period. */
export const yearSectionId = (period: string) => `year-${endYear(period)}`;

/** Orders periods: the running ones first, then the latest end, then the latest start. */
export function byLatestEnd(a: string, b: string): number {
  // "present" sorts after every number.
  const end = (period: string) =>
    endYear(period) === "present" ? "present" : parts(period).at(-1)!;
  return end(b).localeCompare(end(a)) || b.localeCompare(a);
}

/** Groups work by the year of its end: the running work first, then the latest year. */
export function groupByEndYear<T extends { workingPeriod: string }>(
  items: readonly T[],
): { year: string; id: string; items: T[] }[] {
  const groups = new Map<string, T[]>();
  for (const item of [...items].sort((a, b) =>
    byLatestEnd(a.workingPeriod, b.workingPeriod),
  )) {
    const year = endYear(item.workingPeriod);
    groups.set(year, [...(groups.get(year) ?? []), item]);
  }
  return [...groups].map(([year, members]) => ({
    year,
    id: yearSectionId(members[0].workingPeriod),
    items: members,
  }));
}
