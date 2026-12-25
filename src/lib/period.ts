const parts = (period: string) => period.split(/[–-]/).map((p) => p.trim());

/** The year in which a period such as `2018.05–2024.09` ended, or `present` while it runs. */
export function endYear(period: string): string {
  return /^\d{4}/.exec(parts(period).at(-1)!)?.[0] ?? "present";
}

/** Orders periods: the running ones first, then the latest end, then the latest start. */
export function byLatestEnd(a: string, b: string): number {
  // "present" sorts after every number.
  const end = (period: string) =>
    endYear(period) === "present" ? "present" : parts(period).at(-1)!;
  return end(b).localeCompare(end(a)) || b.localeCompare(a);
}
