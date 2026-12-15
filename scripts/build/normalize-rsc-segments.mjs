import fs from "node:fs";
import {
  basename,
  dirname,
  isAbsolute,
  join,
  parse,
  relative,
  resolve,
} from "node:path";

function inside(parent, child) {
  const path = relative(parent, child);
  return (
    path !== ".." &&
    !path.startsWith(`..${process.platform === "win32" ? "\\" : "/"}`) &&
    !isAbsolute(path)
  );
}

function assertDirectoryChain(directory) {
  const absolute = resolve(directory);
  const { root } = parse(absolute);
  let current = root;
  for (const component of relative(root, absolute)
    .split(/[\\/]/)
    .filter(Boolean)) {
    current = join(current, component);
    let stat;
    try {
      stat = fs.lstatSync(current);
    } catch {
      throw new Error("Export root or ancestor is unavailable.");
    }
    if (!stat.isDirectory() || stat.isSymbolicLink()) {
      throw new Error("Export root and ancestors must be real directories.");
    }
  }
  return absolute;
}

function describePairs(pairs) {
  const shown = pairs
    .slice(0, 20)
    .map(
      ({ source, target }, index) =>
        `${index + 1}: ${basename(source)} -> ${basename(target)}`,
    );
  if (pairs.length > shown.length)
    shown.push(`+${pairs.length - shown.length} more`);
  return shown.join(", ") || "none";
}

export function planRscSegmentNormalization(outDir) {
  const root = assertDirectoryChain(outDir);
  const existing = new Set();
  const plan = [];

  function visit(directory, components) {
    let entries;
    try {
      entries = fs.readdirSync(directory, { withFileTypes: true });
    } catch {
      throw new Error("Unable to inspect the export directory.");
    }

    for (const entry of entries) {
      const parts = [...components, entry.name];
      const path = join(directory, entry.name);
      if (!inside(root, path))
        throw new Error("Export entry escapes its root.");
      let stat;
      try {
        stat = fs.lstatSync(path);
      } catch {
        throw new Error("Unable to inspect an export entry.");
      }
      if (stat.isSymbolicLink()) {
        throw new Error("Export entries must not be symbolic links.");
      }
      existing.add(parts.join("/").toLowerCase());
      const generatedIndex = parts.findIndex((part) =>
        part.startsWith("__next."),
      );
      const isNestedText =
        generatedIndex >= 0 &&
        generatedIndex < parts.length - 1 &&
        entry.name.endsWith(".txt");

      if (stat.isDirectory()) {
        if (isNestedText) {
          throw new Error("Generated RSC text source must be a regular file.");
        }
        visit(path, parts);
      } else if (stat.isFile()) {
        if (!isNestedText) continue;
        const route = join(root, ...parts.slice(0, generatedIndex));
        const target = join(route, parts.slice(generatedIndex).join("."));
        if (
          !inside(route, target) ||
          !inside(root, target) ||
          dirname(target) !== route
        ) {
          throw new Error("Generated RSC target escapes its route.");
        }
        plan.push({ source: path, target });
      } else {
        throw new Error("Export entries must be regular files or directories.");
      }
    }
  }

  visit(root, []);
  const targets = new Set();
  for (const { target } of plan) {
    const folded = relative(root, target).replaceAll("\\", "/").toLowerCase();
    if (existing.has(folded) || targets.has(folded)) {
      throw new Error("Generated RSC target collides with an export entry.");
    }
    targets.add(folded);
  }
  return plan;
}

export function applyRscSegmentNormalization(plan) {
  const completed = [];
  for (let index = 0; index < plan.length; index += 1) {
    const pair = plan[index];
    try {
      fs.renameSync(pair.source, pair.target);
    } catch {
      const remaining = plan.slice(index);
      throw new Error(
        `RSC normalization failed. Completed pairs: ${describePairs(completed)}; ` +
          `remaining pairs: ${describePairs(remaining)}. Rebuild the export cleanly.`,
      );
    }
    completed.push(pair);
  }
  return completed;
}
