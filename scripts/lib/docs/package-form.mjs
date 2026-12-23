// The change package has two forms while the packages opened before the shared
// role form stay open. `registry.legacy_forms` names those packages by path and
// keeps their Spec, Plan and Task sections and package tables as they were
// written; every other package uses the current Registry form. Rows are never
// rewritten to move a package between forms (Spec SDD-CONFORMANCE, 2026-11-18).
//
// Readers take one tuple per table row. `canonicalRows` gives a current-form row
// the column order of the earlier form, so a reader indexes both the same way,
// and keeps the cells by column name in `row.cells` for checks of the cells only
// the current form has.

function legacyFormAt(registry, filePath) {
  const legacy = registry?.legacy_forms;
  if (!legacy || typeof filePath !== "string") return null;
  return legacy.path_regexes.some((pattern) =>
    new RegExp(pattern, "u").test(filePath),
  )
    ? legacy
    : null;
}

/** True when the file belongs to a package that keeps the earlier form. */
export function usesLegacyPackageForm(registry, filePath) {
  return legacyFormAt(registry, filePath) !== null;
}

// Tables the current form added; the earlier form never had them.
const CURRENT_FORM_TABLES = ["spec_checks", "plan_checks"];

/** The package tables that bind the file's package. */
export function packageContractAt(registry, filePath) {
  const legacy = legacyFormAt(registry, filePath);
  if (!legacy) return registry.package_contract;
  const contract = { ...registry.package_contract, ...legacy.package_contract };
  for (const name of CURRENT_FORM_TABLES) delete contract[name];
  return contract;
}

/** The registry as the file's package reads it. */
export function registryAt(registry, filePath) {
  const legacy = legacyFormAt(registry, filePath);
  return legacy
    ? { ...registry, package_contract: packageContractAt(registry, filePath) }
    : registry;
}

/** The profile with the sections the file's form requires. */
export function profileAt(registry, profile, filePath) {
  const sections = legacyFormAt(registry, filePath)?.profiles?.[profile?.id];
  // An earlier-form package predates the common document form.
  return sections
    ? { ...profile, sections, common_document: undefined }
    : profile;
}

const BOOLEAN_CELL = { true: "yes", false: "no" };

// For each table whose current columns differ from the earlier form: the earlier
// column order, each position filled from a current column. A function computes
// the value when no single column carries it.
const CANONICAL = {
  plan: {
    first: "Work Unit",
    current: "Outcome",
    order: [
      "Work Unit",
      "Acceptance",
      "Outcome",
      "Depends On",
      "Owner",
      "Checks",
    ],
  },
  evidence: {
    first: "Evidence ID",
    order: [
      "Evidence ID",
      "Criteria",
      "Work Unit",
      (cells) =>
        cells.Command && cells.Command !== "none"
          ? cells.Command
          : cells.Method,
      "Input",
      "Result",
      "Location",
      (cells) => BOOLEAN_CELL[cells.Required] ?? cells.Required,
      "Resolves",
    ],
  },
  criterion_acceptance: {
    first: "Criterion",
    current: "Intent",
    order: ["Criterion", "Acceptance", "Evidence", "Decision"],
  },
  execution_items: {
    first: "Item",
    current: "Owner",
    // The current form has no Evidence column; the package audit derives it.
    order: ["Item", "Work Unit", "Status", "Blocker", () => undefined],
  },
};

/** True when the binding is the current form of a table whose columns changed. */
export function isCurrentForm(kind, binding) {
  const canonical = CANONICAL[kind];
  if (!canonical || !Array.isArray(binding?.columns)) return false;
  return binding.columns.includes(canonical.current ?? canonical.first);
}

/** Rows in the earlier form's column order; `row.cells` keeps the current cells by name. */
export function canonicalRows(kind, binding, rows) {
  if (!isCurrentForm(kind, binding)) return rows;
  const { order } = CANONICAL[kind];
  return rows.map((row) => {
    const cells = Object.fromEntries(
      binding.columns.map((column, index) => [column, row[index]]),
    );
    const canonical = order.map((source) =>
      typeof source === "function" ? source(cells) : cells[source],
    );
    canonical.cells = cells;
    return canonical;
  });
}
