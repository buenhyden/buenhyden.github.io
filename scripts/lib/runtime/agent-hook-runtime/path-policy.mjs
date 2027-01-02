import { lstatSync, realpathSync, statSync } from "node:fs";
import path from "node:path";

function malformedPathClassification() {
  return { blocked: true, protectedWrite: false };
}

function hasTraversalSegment(value) {
  return value.split(/[\\/]+/u).includes("..");
}

function hasAmbiguousWindowsComponent(value) {
  return (
    typeof value === "string" &&
    value
      .split(/[\\/]+/u)
      .some(
        (component) =>
          component !== "" && component !== "." && /[. ]$/u.test(component),
      )
  );
}

function describePath(value) {
  if (
    typeof value !== "string" ||
    value.trim() === "" ||
    value.includes("\0") ||
    hasTraversalSegment(value) ||
    /^(?:\\\\|\/\/)[?.][\\/]/u.test(value)
  ) {
    return { kind: "malformed" };
  }
  if (/^(?:\\\\|\/\/)[^\\/]+[\\/]+[^\\/]+(?:[\\/]|$)/u.test(value)) {
    return { kind: "absolute", flavor: "windows", value };
  }
  if (/^[A-Za-z]:[\\/]/u.test(value)) {
    return { kind: "absolute", flavor: "windows", value };
  }
  if (path.posix.isAbsolute(value)) {
    return value.includes("\\")
      ? { kind: "malformed" }
      : { kind: "absolute", flavor: "posix", value };
  }
  if (path.win32.isAbsolute(value) || /^[A-Za-z]:/u.test(value)) {
    return { kind: "malformed" };
  }
  return { kind: "relative", value };
}

function pathApi(flavor) {
  return flavor === "windows" ? path.win32 : path.posix;
}

function comparisonPath(value, flavor) {
  const normalized = pathApi(flavor).normalize(value);
  return flavor === "windows" ? normalized.toLowerCase() : normalized;
}

function relativeWithin(base, target, flavor) {
  const api = pathApi(flavor);
  const relativePath = api.relative(
    comparisonPath(base, flavor),
    comparisonPath(target, flavor),
  );
  if (
    api.isAbsolute(relativePath) ||
    relativePath === ".." ||
    relativePath.startsWith(`..${api.sep}`)
  ) {
    return undefined;
  }
  return relativePath;
}

function canonicalRelativePath(relativePath) {
  return relativePath
    .replaceAll("\\", "/")
    .replace(/^\.\//u, "")
    .replace(/\/+$/u, "");
}

function protectedRelativePath(relativePath, flavor) {
  const canonical = canonicalRelativePath(relativePath);
  const compared = flavor === "windows" ? canonical.toLowerCase() : canonical;
  return (
    compared === ".git" ||
    compared.startsWith(".git/") ||
    compared.includes("/.git/")
  );
}

const FORBIDDEN_AGENT_DIR_PREFIX =
  /^(?:\.agent|\.gemini|\.cursor|\.windsurf|docs\/00\.agent-governance|docs\/02\.architecture)(?:\/|$)/iu;
const FORBIDDEN_AGENT_INSTRUCTION_BASENAME =
  /^(?:gemini\.md|agents\.override\.md|claude\.local\.md|codex\.md)$/iu;

function forbiddenAgentSurface(relativePath) {
  const canonical = canonicalRelativePath(relativePath);
  if (FORBIDDEN_AGENT_DIR_PREFIX.test(canonical)) return true;
  const basename = path.posix.basename(canonical);
  return FORBIDDEN_AGENT_INSTRUCTION_BASENAME.test(basename);
}

function physicalPathSupported(flavor) {
  return (
    (flavor === "posix" && process.platform !== "win32") ||
    (flavor === "windows" && process.platform === "win32")
  );
}

function closestPhysicalTarget(target, flavor) {
  const api = pathApi(flavor);
  const suffix = [];
  let candidate = target;
  while (true) {
    try {
      const stats = lstatSync(candidate);
      let physical;
      try {
        physical = realpathSync.native(candidate);
      } catch {
        // An existing but unresolved entry is a broken link/reparse point.
        return undefined;
      }
      const physicalStats = stats.isSymbolicLink() ? statSync(physical) : stats;
      if (suffix.length > 0 && !physicalStats.isDirectory()) return undefined;
      return api.resolve(physical, ...suffix.reverse());
    } catch (error) {
      if (error?.code !== "ENOENT") return undefined;
    }
    const parent = api.dirname(candidate);
    if (parent === candidate) return undefined;
    suffix.push(api.basename(candidate));
    candidate = parent;
  }
}

// Whether the physical target is as safe as the lexical one, and where it lands.
// `physicalRelative` is absent when no native resolution applies, so a caller
// matches only the lexical path, as it did before links were considered.
function physicalClassification({
  allowSyntheticWorkspace,
  lexicalProtected,
  lexicalTarget,
  workspaceRoot,
  flavor,
}) {
  if (!physicalPathSupported(flavor)) return { safe: true };
  let physicalRoot;
  try {
    physicalRoot = realpathSync.native(workspaceRoot);
  } catch (error) {
    // Cross-platform lexical unit cases opt into synthetic roots explicitly.
    // Runtime callers always fail closed when native authority does not exist.
    return {
      safe: allowSyntheticWorkspace === true && error?.code === "ENOENT",
    };
  }
  const physicalTarget = closestPhysicalTarget(lexicalTarget, flavor);
  if (physicalTarget === undefined) return { safe: false };
  const physicalRelative = relativeWithin(physicalRoot, physicalTarget, flavor);
  if (
    physicalRelative === undefined ||
    physicalRelative === "" ||
    physicalRelative === "."
  ) {
    return { safe: false };
  }
  return {
    safe: protectedRelativePath(physicalRelative, flavor) === lexicalProtected,
    physicalRelative: canonicalRelativePath(physicalRelative),
  };
}

function absoluteBase(value) {
  if (value === undefined) return undefined;
  const described = describePath(value);
  return described.kind === "absolute" ? described : { kind: "malformed" };
}

function pathClassification({
  allowSyntheticWorkspace,
  cwd,
  filePath,
  workspaceRoot,
}) {
  const describedFile = describePath(filePath);
  if (describedFile.kind === "malformed") {
    return malformedPathClassification();
  }
  const describedRoot = absoluteBase(workspaceRoot);
  if (!describedRoot || describedRoot.kind === "malformed") {
    return malformedPathClassification();
  }

  let relativePath;
  let lexicalTarget;
  const flavor = describedRoot.flavor;
  if (
    flavor === "windows" &&
    (hasAmbiguousWindowsComponent(describedRoot.value) ||
      hasAmbiguousWindowsComponent(cwd) ||
      hasAmbiguousWindowsComponent(describedFile.value))
  ) {
    return malformedPathClassification();
  }
  if (describedFile.kind === "absolute") {
    if (describedFile.flavor !== flavor) {
      return malformedPathClassification();
    }
    relativePath = relativeWithin(
      describedRoot.value,
      describedFile.value,
      flavor,
    );
    if (relativePath === undefined) return malformedPathClassification();
    lexicalTarget = pathApi(flavor).normalize(describedFile.value);
  } else {
    const describedCwd = absoluteBase(cwd);
    if (
      !describedCwd ||
      describedCwd.kind === "malformed" ||
      describedCwd.flavor !== flavor ||
      relativeWithin(describedRoot.value, describedCwd.value, flavor) ===
        undefined
    ) {
      return malformedPathClassification();
    }
    if (flavor === "posix" && describedFile.value.includes("\\")) {
      return malformedPathClassification();
    }
    const resolvedTarget = pathApi(flavor).resolve(
      describedCwd.value,
      describedFile.value,
    );
    lexicalTarget = resolvedTarget;
    relativePath = relativeWithin(describedRoot.value, resolvedTarget, flavor);
    if (relativePath === undefined) {
      return malformedPathClassification();
    }
  }
  if (relativePath === "" || relativePath === ".") {
    return malformedPathClassification();
  }
  const protectedWrite = protectedRelativePath(relativePath, flavor);
  const physical = physicalClassification({
    allowSyntheticWorkspace,
    flavor,
    lexicalProtected: protectedWrite,
    lexicalTarget,
    workspaceRoot: describedRoot.value,
  });
  if (!physical.safe) {
    return malformedPathClassification();
  }
  return {
    blocked: false,
    flavor,
    protectedWrite,
    relativePath: canonicalRelativePath(relativePath),
    physicalRelativePath: physical.physicalRelative,
  };
}

// Whether the Role's own declaration refuses these targets. It runs only after
// the workspace and protected-path rules have already allowed them, so a
// declaration can narrow what a Role may write and can never widen it. Both the
// requested path and the path it physically lands on must be declared, so a
// link inside a declared directory cannot carry a write somewhere undeclared.
function declarationDenies(roleAuthority, classifications) {
  if (roleAuthority === undefined) return false;
  if (roleAuthority.accessClass === "read-only") return true;
  if (roleAuthority.accessClass !== "scoped-write") return false;
  // A Windows path is compared lowercased, so its declared globs are too.
  const declared = (relativePath, flavor) =>
    roleAuthority.writePaths.some((glob) =>
      path.matchesGlob(
        relativePath,
        flavor === "windows" ? glob.toLowerCase() : glob,
      ),
    );
  return classifications.some(
    (entry) =>
      !declared(entry.relativePath, entry.flavor) ||
      (entry.physicalRelativePath !== undefined &&
        !declared(entry.physicalRelativePath, entry.flavor)),
  );
}

export function classifyWritePolicy({
  allowSyntheticWorkspace = false,
  cwd,
  paths,
  workspaceRoot,
  roleAuthority,
}) {
  if (!Array.isArray(paths) || paths.length === 0) {
    return {
      outcome: "deny",
      code: "WRITE_BLOCKED",
      message: "Write target is blocked by shared path safety policy.",
    };
  }
  const classifications = paths.map((filePath) =>
    pathClassification({
      allowSyntheticWorkspace,
      cwd,
      filePath,
      workspaceRoot,
    }),
  );
  if (classifications.some((entry) => entry.blocked || entry.protectedWrite)) {
    return {
      outcome: "deny",
      code: "WRITE_BLOCKED",
      message: "Write target is blocked by shared path safety policy.",
    };
  }
  if (
    classifications.some(
      (entry) =>
        forbiddenAgentSurface(entry.relativePath) ||
        (entry.physicalRelativePath !== undefined &&
          forbiddenAgentSurface(entry.physicalRelativePath)),
    )
  ) {
    return {
      outcome: "deny",
      code: "WRITE_BLOCKED",
      message:
        "Write target is a retired or forbidden agent surface; keep agent configuration under .agents, .claude, .codex and AGENTS.md/CLAUDE.md only.",
    };
  }
  if (declarationDenies(roleAuthority, classifications)) {
    return {
      outcome: "deny",
      code: "ROLE_WRITE_BLOCKED",
      message:
        `Role ${roleAuthority.role} declares ${roleAuthority.accessClass} authority, ` +
        "which does not cover this write target.",
    };
  }
  return {
    outcome: "allow",
    code: "WRITE_ALLOWED",
    message: "Write may continue through native authorization.",
  };
}
