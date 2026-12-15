/**
 * The shapes and comparisons every document-contract family is built from.
 *
 * `document-contract-model.mjs` and `document-contract-stage99.mjs` each raise
 * findings and each need the same object shape and the same object test. Naming
 * them here is what lets the Stage 99 family live in its own module without
 * either importing the other's rules, and without a second definition drifting.
 */

/** One finding, in the shape every validator in this family reports. */
export const finding = (code, path, message) => ({ code, path, message });

/** An object that is not an array and not null, which is what a contract is. */
export const isPlainObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

/** Value equality by canonical JSON, which is how a contract compares defaults. */
export const valuesEqual = (left, right) =>
  JSON.stringify(left) === JSON.stringify(right);
