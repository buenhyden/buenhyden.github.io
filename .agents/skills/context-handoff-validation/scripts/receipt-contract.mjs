import path from "node:path";

export const LIMITATIONS = [
  "Controller-selected context is local evidence, not authenticated by this CLI.",
  "PASS grants no approval and does not relax sandbox controls.",
  "This snapshot is not an atomic lock; revalidate after relevant state changes.",
  "Recorded argv is data and is never executed.",
];
export class ValidationError extends Error {
  constructor(code, status = "INPUT_ERROR") {
    super(code);
    this.code = code;
    this.status = status;
  }
}
const fail = () => {
  throw new ValidationError("INPUT_SCHEMA");
};
const record = (value, keys) => {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    Object.keys(value).length !== keys.length ||
    keys.some((key) => !Object.hasOwn(value, key))
  )
    fail();
};
const string = (value) => {
  if (typeof value !== "string" || !value.trim()) fail();
};
const array = (value, check) => {
  if (!Array.isArray(value)) fail();
  value.forEach(check);
};
const bool = (value) => {
  if (typeof value !== "boolean") fail();
};
const sha = (value, size) => {
  if (
    typeof value !== "string" ||
    !new RegExp(`^[a-f0-9]{${size}}$`, "u").test(value)
  )
    fail();
};
const unique = (values) => {
  if (new Set(values).size !== values.length) fail();
};
function paths(value) {
  array(value, string);
  unique(value);
}
function files(value) {
  array(value, (file) => {
    record(file, ["path", "sha256"]);
    string(file.path);
    if (file.sha256 !== null) sha(file.sha256, 64);
  });
  unique(value.map((file) => file.path));
}
function budget(value) {
  record(value, ["attempts", "tokens", "observation_source"]);
  string(value.observation_source);
  for (const key of ["attempts", "tokens"]) {
    record(value[key], ["max", "used"]);
    for (const number of Object.values(value[key]))
      if (number !== null && (!Number.isSafeInteger(number) || number < 0))
        fail();
  }
}
export function safePath(value) {
  if (
    typeof value !== "string" ||
    !value ||
    path.posix.isAbsolute(value) ||
    // eslint-disable-next-line no-control-regex -- reject control characters in declared file paths
    /[\\:%\x00-\x1f\x7f]/u.test(value)
  )
    return false;
  const parts = value.split("/");
  if (parts.some((part) => !part || part === "." || part === ".."))
    return false;
  const lowered = parts.map((part) => part.toLowerCase());
  if (
    lowered.some(
      (part) =>
        [".git", ".ssh", ".aws", ".azure", ".git-credentials"].includes(part) ||
        part === ".env" ||
        part.startsWith(".env.") ||
        /^(?:auth|credentials?|secrets?|tokens?)\.json$/u.test(part) ||
        /^(?:id_rsa|id_ed25519|\.npmrc|\.netrc)$/u.test(part) ||
        /\.(?:pem|key|p12|pfx)$/u.test(part),
    )
  )
    return false;
  return !/(?:^|\/)\.(?:codex|claude)\/(?:sessions|projects|logs|history|auth|settings\.local)(?:[/.]|$)/iu.test(
    value,
  );
}
export function validateInputs(receipt, context) {
  record(receipt, [
    "schema_version",
    "task_id",
    "repo_id",
    "worktree_id",
    "base_head",
    "files",
    "approval_refs",
    "ownership",
    "changes",
    "checks",
    "unresolved",
    "budget",
    "redaction",
  ]);
  record(context, [
    "schema_version",
    "task_id",
    "repo_id",
    "worktree_id",
    "approvals",
    "ownership",
    "required_checks",
    "budget",
    "allowed_classifications",
  ]);
  for (const data of [receipt, context]) {
    if (![2, 3].includes(data.schema_version)) fail();
    for (const key of ["task_id", "repo_id", "worktree_id"]) string(data[key]);
    budget(data.budget);
  }
  if (receipt.schema_version !== context.schema_version) fail();
  sha(receipt.base_head, 40);
  files(receipt.files);
  array(receipt.approval_refs, (item) => {
    record(item, ["id", "scope", "revision"]);
    Object.values(item).forEach(string);
  });
  unique(receipt.approval_refs.map((item) => item.id));
  array(context.approvals, (item) => {
    record(item, [
      "id",
      "scope",
      "revision",
      "active",
      "paths",
      ...(context.schema_version === 3 ? ["actions"] : []),
    ]);
    for (const key of ["id", "scope", "revision"]) string(item[key]);
    bool(item.active);
    paths(item.paths);
    if (context.schema_version === 3) {
      array(item.actions, (action) => {
        if (!["added", "modified", "deleted"].includes(action)) fail();
      });
      if (!item.actions.length) fail();
      unique(item.actions);
    }
  });
  unique(context.approvals.map((item) => item.id));
  record(receipt.ownership, ["writer", "read", "write"]);
  record(context.ownership, ["writer", "read", "write", "conflicts"]);
  for (const ownership of [receipt.ownership, context.ownership]) {
    string(ownership.writer);
    paths(ownership.read);
    paths(ownership.write);
  }
  array(context.ownership.conflicts, (item) => {
    record(item, ["path", "writer"]);
    string(item.path);
    string(item.writer);
  });
  array(receipt.changes, (item) => {
    record(item, ["path", "kind", "scope"]);
    string(item.path);
    string(item.scope);
    if (!["added", "modified", "deleted", "untouched"].includes(item.kind))
      fail();
  });
  unique(receipt.changes.map((item) => item.path));
  array(receipt.checks, (item) => {
    record(item, [
      "label",
      "argv",
      "head",
      "files",
      "exit_code",
      "required",
      "result",
      "evidence_ref",
    ]);
    string(item.label);
    array(item.argv, string);
    if (!item.argv.length) fail();
    sha(item.head, 40);
    files(item.files);
    bool(item.required);
    string(item.evidence_ref);
    if (item.exit_code !== null && !Number.isSafeInteger(item.exit_code))
      fail();
    if (!["passed", "failed", "skipped", "unobserved"].includes(item.result))
      fail();
  });
  unique(receipt.checks.map((item) => item.label));
  array(context.required_checks, (item) => {
    record(item, ["label", "paths"]);
    string(item.label);
    paths(item.paths);
  });
  unique(context.required_checks.map((item) => item.label));
  array(receipt.unresolved, (item) => {
    record(item, ["id", "blocking", "next_action"]);
    string(item.id);
    bool(item.blocking);
    string(item.next_action);
  });
  record(receipt.redaction, ["complete", "classification"]);
  bool(receipt.redaction.complete);
  string(receipt.redaction.classification);
  paths(context.allowed_classifications);
}
export function declaredPaths(receipt, context) {
  return [
    ...new Set([
      ...receipt.files.map((file) => file.path),
      ...receipt.ownership.read,
      ...receipt.ownership.write,
      ...receipt.changes.map((item) => item.path),
      ...receipt.checks.flatMap((item) => item.files.map((file) => file.path)),
      ...context.ownership.read,
      ...context.ownership.write,
      ...context.ownership.conflicts.map((item) => item.path),
      ...context.approvals.flatMap((item) => item.paths),
      ...context.required_checks.flatMap((item) => item.paths),
    ]),
  ];
}
export function result(
  status,
  reason_codes = [],
  checked_head = null,
  checked_paths = [],
  blocking_checks = [],
) {
  return {
    status,
    reason_codes: [...new Set(reason_codes)],
    checked_head,
    checked_paths,
    blocking_checks,
    limitations: LIMITATIONS,
  };
}
export function validateReceipt({ receipt, context, current }) {
  validateInputs(receipt, context);
  if (declaredPaths(receipt, context).some((item) => !safePath(item)))
    return result("BLOCKED", ["PRIVATE_OR_UNSAFE_PATH"]);
  record(current, ["head", "repo_id", "worktree_id", "files"]);
  sha(current.head, 40);
  string(current.repo_id);
  string(current.worktree_id);
  files(current.files);
  if (current.files.some((item) => !safePath(item.path)))
    return result("BLOCKED", ["PRIVATE_OR_UNSAFE_PATH"]);
  const blocked = [];
  const stale = [];
  const checks = [];
  const inspectedPaths = [
    ...receipt.files,
    ...receipt.checks.flatMap((check) => check.files),
  ].map((file) => file.path);
  if (
    inspectedPaths.some(
      (file) =>
        ![...receipt.ownership.read, ...receipt.ownership.write].includes(
          file,
        ) ||
        ![...context.ownership.read, ...context.ownership.write].includes(file),
    )
  )
    return result("BLOCKED", ["OWNERSHIP_MISMATCH"]);
  const actual = new Map(current.files.map((file) => [file.path, file.sha256]));
  const observed = new Map(
    receipt.files.map((file) => [file.path, file.sha256]),
  );
  if (
    receipt.task_id !== context.task_id ||
    ["repo_id", "worktree_id"].some(
      (key) => receipt[key] !== context[key] || context[key] !== current[key],
    )
  )
    blocked.push("TARGET_MISMATCH");
  if (receipt.base_head !== current.head) stale.push("HEAD_MISMATCH");
  for (const file of receipt.files) {
    if (!actual.has(file.path))
      throw new ValidationError("SNAPSHOT_INCOMPLETE");
    if (actual.get(file.path) !== file.sha256) stale.push("FILE_MISMATCH");
    if (
      ![...receipt.ownership.read, ...receipt.ownership.write].includes(
        file.path,
      )
    )
      blocked.push("OWNERSHIP_MISMATCH");
  }
  const approvals = receipt.approval_refs.map((ref) =>
    context.approvals.find(
      (item) =>
        item.id === ref.id &&
        item.scope === ref.scope &&
        item.revision === ref.revision &&
        item.active,
    ),
  );
  if (approvals.some((item) => !item)) blocked.push("APPROVAL_INVALID");
  if (
    receipt.ownership.writer !== context.ownership.writer ||
    receipt.ownership.read.some(
      (item) =>
        ![...context.ownership.read, ...context.ownership.write].includes(item),
    ) ||
    receipt.ownership.write.some(
      (item) => !context.ownership.write.includes(item),
    )
  )
    blocked.push("OWNERSHIP_MISMATCH");
  if (
    context.ownership.conflicts.some(
      (item) =>
        receipt.ownership.write.includes(item.path) &&
        item.writer !== receipt.ownership.writer,
    )
  )
    blocked.push("WRITER_CONFLICT");
  for (const file of receipt.ownership.write) {
    if (
      !observed.has(file) ||
      !approvals.some((item) => item?.paths.includes(file))
    )
      blocked.push("APPROVAL_INVALID");
  }
  for (const change of receipt.changes) {
    if (!observed.has(change.path)) blocked.push("CHANGE_UNTRACKED");
    if (
      change.kind !== "untouched" &&
      (!receipt.ownership.write.includes(change.path) ||
        !approvals.some(
          (item) =>
            item?.scope === change.scope &&
            item.paths.includes(change.path) &&
            (receipt.schema_version === 2 ||
              item.actions.includes(change.kind)),
        ))
    )
      blocked.push("APPROVAL_INVALID");
    if (change.kind === "deleted" && observed.get(change.path) !== null) fail();
    if (
      ["added", "modified"].includes(change.kind) &&
      observed.get(change.path) === null
    )
      fail();
  }
  for (const { label } of context.required_checks)
    if (!receipt.checks.some((item) => item.label === label))
      blocked.push("CHECK_MISSING");
  receipt.checks.forEach((check, index) => {
    const selected = context.required_checks.find(
      (item) => item.label === check.label,
    );
    const required = check.required || Boolean(selected);
    if (required && (check.result !== "passed" || check.exit_code !== 0)) {
      blocked.push("CHECK_FAILED_OR_UNOBSERVED");
      checks.push(index);
    }
    if (
      required &&
      (check.head !== current.head ||
        check.files.some(
          (file) =>
            !actual.has(file.path) || actual.get(file.path) !== file.sha256,
        ) ||
        (selected?.paths ?? []).some(
          (file) =>
            !check.files.some(
              (item) => item.path === file && item.sha256 === actual.get(file),
            ),
        ))
    ) {
      stale.push("CHECK_STALE");
      checks.push(index);
    }
  });
  if (receipt.unresolved.some((item) => item.blocking))
    blocked.push("UNRESOLVED_BLOCKER");
  for (const key of ["attempts", "tokens"]) {
    const currentBudget = context.budget[key];
    const reported = receipt.budget[key];
    if (
      currentBudget.max !== null &&
      (currentBudget.used === null || currentBudget.used >= currentBudget.max)
    )
      blocked.push(
        currentBudget.used === null ? "BUDGET_UNOBSERVED" : "BUDGET_EXHAUSTED",
      );
    if (
      reported.max !== null &&
      reported.used !== null &&
      reported.used >= reported.max
    )
      blocked.push("BUDGET_EXHAUSTED");
    if (
      reported.max !== currentBudget.max ||
      reported.used !== currentBudget.used
    )
      stale.push("BUDGET_STALE");
  }
  if (
    !receipt.redaction.complete ||
    receipt.redaction.classification === "private" ||
    !context.allowed_classifications.includes(receipt.redaction.classification)
  )
    blocked.push("PRIVATE_INPUT");
  return result(
    blocked.length ? "BLOCKED" : stale.length ? "NEEDS_REVALIDATION" : "PASS",
    [...blocked, ...stale],
    current.head,
    receipt.files.map((file) => file.path),
    [...new Set(checks)],
  );
}
