/** One page of a list. A page number out of range gives the nearest page. */
export function pageOf<T>(
  items: readonly T[],
  requested: number,
  size: number,
) {
  const totalPages = Math.max(1, Math.ceil(items.length / size));
  const page = Math.min(totalPages, Math.max(1, Math.trunc(requested) || 1));
  return {
    page,
    totalPages,
    items: items.slice((page - 1) * size, page * size),
  };
}
