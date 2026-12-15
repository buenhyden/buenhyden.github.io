/**
 * Cap a taxonomy list to the first `limit` entries and report how many are
 * hidden, so the article meta line can show `A / B +N` instead of dumping
 * every category (which turns into a multi-line wall on narrow screens).
 */
export function capCategories<T>(
  categories: T[] | undefined,
  limit = 2,
): { shown: T[]; hiddenCount: number } {
  const list = categories ?? [];
  return {
    shown: list.slice(0, limit),
    hiddenCount: Math.max(0, list.length - limit),
  };
}
