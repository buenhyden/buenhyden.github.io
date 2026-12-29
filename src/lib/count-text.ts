/** What follows a number, with its own space: for one, then for any other number. */
export type CountLabel = readonly [one: string, other: string];

export const countText = (count: number, [one, other]: CountLabel) =>
  `${count}${count === 1 ? one : other}`;
