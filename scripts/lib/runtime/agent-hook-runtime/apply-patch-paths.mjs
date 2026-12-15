// Resolves the write targets of one Codex `apply_patch` envelope.
//
// Codex reports `tool_name: "apply_patch"` with the whole patch in
// `tool_input.command`, even when the configured matcher uses the documented
// `Edit`/`Write` aliases. The shared pre-edit authority classifies paths, not
// patch text, so this module is the single place that turns the native patch
// envelope into the path list that policy already knows how to judge.
//
// Ambiguity fails closed: an unparseable envelope resolves to no paths, and the
// caller denies. Silently returning an empty list from a patch that does touch
// files would hand policy an unsafe allow.

const BEGIN = "*** Begin Patch";
const END = "*** End Patch";

// `Move to` names a destination for the preceding `Update File`; both the
// source and the destination are write targets and both must satisfy policy.
const FILE_DIRECTIVES = Object.freeze({
  "*** Add File:": "file",
  "*** Update File:": "file",
  "*** Delete File:": "file",
  "*** Move to:": "move",
});

// The write policy judges paths, and it compares them literally: a target still
// wrapped in its quotes compares unequal to `.git`, so the protected-root guard
// would pass it through. Anything that is not a plain path is therefore not a
// path this runtime can classify.
function isPlainPath(value) {
  return (
    value !== "" &&
    // eslint-disable-next-line no-control-regex
    !/[\u0000-\u001F\u007F]/u.test(value) &&
    !/^["']|["']$/u.test(value)
  );
}

function directiveOf(line) {
  for (const [prefix, kind] of Object.entries(FILE_DIRECTIVES)) {
    if (line.startsWith(prefix)) {
      return { kind, prefix, value: line.slice(prefix.length).trim() };
    }
  }
  return undefined;
}

export function parseApplyPatchPaths(command) {
  if (typeof command !== "string") return { ok: false };
  const lines = command.split(/\r?\n/u);
  while (lines.length > 0 && lines.at(-1).trim() === "") lines.pop();
  if (
    lines.length < 2 ||
    lines[0].trim() !== BEGIN ||
    lines.at(-1).trim() !== END
  ) {
    return { ok: false };
  }

  const paths = [];
  let sawFileDirective = false;
  let previousWasUpdate = false;
  for (const line of lines.slice(1, -1)) {
    const directive = directiveOf(line);
    if (directive === undefined) {
      previousWasUpdate = false;
      continue;
    }
    if (!isPlainPath(directive.value)) return { ok: false };
    // A destination without a preceding source is not a patch this runtime
    // can classify, so it is malformed rather than an empty allow.
    if (directive.kind === "move" && !previousWasUpdate) return { ok: false };
    paths.push(directive.value);
    sawFileDirective ||= directive.kind === "file";
    previousWasUpdate = directive.prefix === "*** Update File:";
  }

  return sawFileDirective ? { ok: true, paths } : { ok: false };
}
