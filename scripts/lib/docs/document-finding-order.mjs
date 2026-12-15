/**
 * The order every document-contract report is read in.
 *
 * `document-contract-primitives.mjs` owns the shape of a finding; this module
 * owns the one ordering its readers rely on. It lives apart from both because
 * the comparator comes from the contract model, and a module that imported the
 * model to sort could not be imported by the model in turn.
 */
import { compareRepositoryPaths } from "./document-contract-model.mjs";

/** Findings in repository-path order, stable across runs and platforms. */
export const sortFindings = (items) =>
  items.sort((left, right) =>
    compareRepositoryPaths(
      [left.code, left.path, left.message].join("\0"),
      [right.code, right.path, right.message].join("\0"),
    ),
  );
