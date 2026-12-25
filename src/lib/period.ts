/** The year in which a period such as `2018.05–2024.09` ended, or `present` while it runs. */
export function endYear(period: string): string {
  const end = period.split("–").at(-1)!.trim();
  return /^\d{4}/.exec(end)?.[0] ?? "present";
}
