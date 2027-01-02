import { safePath, ValidationError } from "./receipt-contract.mjs";

const identity = [
  "request_ref",
  "request_digest",
  "request_revision",
  "workspace_id",
];
const scopeFields = [
  "in_scope",
  "out_of_scope",
  "constraints",
  "acceptance_criteria",
  "expected_checks",
];
const actions = [
  "inspection",
  "draft-authoring",
  "implementation",
  "operation",
  "completion",
];
const kinds = ["added", "modified", "deleted"];
const has = (value) => typeof value === "string" && value.trim().length > 0;
const list = (value) => Array.isArray(value) && value.every(has);
const object = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const sameSet = (left, right) =>
  left.every((item) => right.includes(item)) &&
  right.every((item) => left.includes(item));
const mutationId = ({ scope, kind, path }) => `${scope}:${kind}:${path}`;
const material = (value) =>
  object(value) &&
  Object.entries(value).every(
    ([file, digest]) =>
      safePath(file) &&
      typeof digest === "string" &&
      /^[a-f0-9]{64}$/u.test(digest),
  );
const briefFields = [
  ...identity,
  ...scopeFields,
  "contract_version",
  "brief_id",
  "revision",
  "baseline_id",
  "goal",
  "known_facts",
  "assumptions",
  "unresolved_questions",
  "risk",
  "authority_ref",
  "allowed_mutations",
  "material_inputs",
  "state",
];

export function validateBrief(brief, request, receipt, context) {
  const invalid = () => {
    throw new ValidationError("BRIEF_INPUT");
  };
  const stale = (code) => {
    throw new ValidationError(code, "NEEDS_REVALIDATION");
  };
  const blocked = (code) => {
    throw new ValidationError(code, "BLOCKED");
  };
  if (
    !object(brief) ||
    !object(request) ||
    !sameSet(
      Object.keys(brief),
      "task_id" in brief ? [...briefFields, "task_id"] : briefFields,
    ) ||
    // A task spans requests: a resumed session or another provider admits a
    // brief with the same task_id and shares its question budget.
    ("task_id" in brief &&
      !(
        typeof brief.task_id === "string" &&
        /^[A-Za-z0-9._:-]{1,128}$/u.test(brief.task_id)
      ))
  )
    invalid();
  if (
    brief.contract_version !== "1.0.0" ||
    !has(brief.brief_id) ||
    !Number.isSafeInteger(brief.revision) ||
    brief.revision < 1 ||
    !has(brief.baseline_id) ||
    !has(brief.goal) ||
    !has(request.goal) ||
    !identity.every((key) => has(brief[key]) && has(request[key])) ||
    !/^[a-f0-9]{64}$/u.test(brief.request_digest) ||
    !/^[a-f0-9]{64}$/u.test(request.request_digest) ||
    !scopeFields.every((key) => list(brief[key]) && list(request[key])) ||
    !brief.in_scope.length ||
    !brief.acceptance_criteria.length ||
    ![
      ...brief.in_scope,
      ...brief.out_of_scope,
      ...request.in_scope,
      ...request.out_of_scope,
    ].every(safePath) ||
    !list(brief.assumptions) ||
    !list(brief.allowed_mutations) ||
    !Array.isArray(brief.known_facts) ||
    !brief.known_facts.every(
      (fact) =>
        object(fact) &&
        has(fact.claim) &&
        Array.isArray(fact.source_refs) &&
        fact.source_refs.length > 0 &&
        fact.source_refs.every(
          (source) =>
            object(source) &&
            [
              "source_id",
              "logical_uri",
              "content_digest",
              "revision",
              "observed_at",
              "access_scope",
            ].every((key) => has(source[key])) &&
            ["document", "code", "session", "observation"].includes(
              source.kind,
            ) &&
            ["untrusted", "reviewed-source"].includes(source.trust),
        ),
    ) ||
    !Array.isArray(brief.unresolved_questions) ||
    !brief.unresolved_questions.every(
      (item) =>
        object(item) &&
        has(item.question) &&
        list(item.affected_actions) &&
        item.affected_actions.length > 0 &&
        has(item.recommendation),
    ) ||
    !material(brief.material_inputs) ||
    !material(request.material_inputs) ||
    ![
      "discovered",
      "needs-clarification",
      "ready",
      "stale",
      "withdrawn",
    ].includes(brief.state) ||
    !["low", "medium", "high"].includes(brief.risk) ||
    (brief.authority_ref !== null && !has(brief.authority_ref)) ||
    (request.authority_ref !== null && !has(request.authority_ref)) ||
    !["current-request", "approved-contract", "draft"].includes(
      request.authority_kind,
    ) ||
    !actions.includes(request.action) ||
    typeof request.withdrawn !== "boolean" ||
    !Array.isArray(request.mutations) ||
    !request.mutations.every(
      (item) =>
        object(item) &&
        has(item.scope) &&
        !item.scope.includes(":") &&
        safePath(item.path) &&
        kinds.includes(item.kind),
    ) ||
    new Set(request.mutations.map((item) => item.path)).size !==
      request.mutations.length
  )
    invalid();

  if (request.withdrawn || brief.state === "withdrawn")
    blocked("BRIEF_WITHDRAWN");
  if (
    brief.state === "stale" ||
    identity.some((key) => brief[key] !== request[key]) ||
    brief.baseline_id !== receipt.base_head ||
    brief.risk !== request.risk ||
    brief.goal !== request.goal ||
    scopeFields.some((key) => !sameSet(brief[key], request[key]))
  )
    stale("BRIEF_STALE");
  if (brief.workspace_id !== context.worktree_id)
    blocked("BRIEF_WORKSPACE_SCOPE");
  if (
    !sameSet(
      brief.expected_checks,
      context.required_checks.map(({ label }) => label),
    )
  )
    blocked("BRIEF_CHECK_SCOPE");
  if (brief.state === "discovered") blocked("BRIEF_NOT_READY");
  if (
    brief.state === "needs-clarification" &&
    !brief.unresolved_questions.length
  )
    blocked("BRIEF_NOT_READY");
  const planned = request.mutations.map(mutationId);
  const wellFormedAction = (value) => {
    if (actions.includes(value)) return true;
    const [scope, kind, file, ...extra] = value.split(":");
    return (
      has(scope) && kinds.includes(kind) && safePath(file) && !extra.length
    );
  };
  if (
    brief.unresolved_questions.some(
      ({ affected_actions }) => !affected_actions.every(wellFormedAction),
    )
  )
    invalid();
  if (
    brief.unresolved_questions.some(({ affected_actions }) =>
      affected_actions.some(
        (item) => item === request.action || planned.includes(item),
      ),
    )
  )
    blocked("BRIEF_CLARIFICATION_REQUIRED");
  if (
    request.authority_kind === "draft" &&
    !["inspection", "draft-authoring"].includes(request.action)
  )
    blocked("BRIEF_DRAFT_ONLY");
  const approvals = context.approvals.filter(
    (item) =>
      item.active &&
      receipt.approval_refs.some(
        (ref) =>
          item.id === ref.id &&
          item.scope === ref.scope &&
          item.revision === ref.revision,
      ),
  );
  const authority = approvals.find(({ id }) => id === request.authority_ref);
  if (
    brief.authority_ref !== request.authority_ref ||
    (request.action !== "inspection" && !authority)
  )
    blocked("BRIEF_AUTHORITY_MISMATCH");
  const excludedPaths = brief.out_of_scope.map((file) => file.toLowerCase());
  if (
    (request.action === "inspection" && request.mutations.length > 0) ||
    !sameSet(brief.allowed_mutations, planned) ||
    !sameSet(
      receipt.ownership.write,
      request.mutations.map((item) => item.path),
    ) ||
    request.mutations.some(
      ({ path, scope, kind }) =>
        !brief.in_scope.includes(path) ||
        excludedPaths.some(
          (excluded) =>
            path.toLowerCase() === excluded ||
            path.toLowerCase().startsWith(`${excluded}/`),
        ) ||
        !approvals.some(
          (approval) =>
            approval.scope === scope &&
            approval.paths.includes(path) &&
            approval.actions?.includes(kind),
        ),
    )
  )
    blocked("BRIEF_MUTATION_SCOPE");
  for (const [file, digest] of Object.entries(brief.material_inputs)) {
    if (
      request.material_inputs[file] !== digest ||
      !receipt.files.some(
        (entry) => entry.path === file && entry.sha256 === digest,
      )
    )
      stale("BRIEF_MATERIAL_INPUT");
  }
  if (
    !sameSet(
      Object.keys(brief.material_inputs),
      Object.keys(request.material_inputs),
    )
  )
    stale("BRIEF_MATERIAL_INPUT");
}
