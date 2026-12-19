/**
 * `@buenhyden/design-system/utils/cn`
 * Zero-dependency, isomorphic class-name composer that filters falsy values,
 * flattens nested arrays/objects, and resolves common Tailwind utility conflicts
 * (such as font-size `text-xs` vs `text-sm`) so consumer `className` overrides
 * work predictably without `!` important modifiers.
 */
type ClassDictionary = Record<string, boolean | null | undefined>;
type ClassValue = string | number | boolean | null | undefined | ClassDictionary | readonly ClassValue[];
declare function cn(...inputs: ClassValue[]): string;

export { type ClassDictionary, type ClassValue, cn, cn as default };
