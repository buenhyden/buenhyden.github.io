// Environment for a Git call that must resolve the caller's own checkout.
// Every GIT_* variable is dropped, so GIT_DIR, GIT_WORK_TREE, GIT_COMMON_DIR or an
// injected config cannot redirect it. Only `safe.directory` pairs from
// GIT_CONFIG_COUNT/KEY_n/VALUE_n are kept and renumbered: a sandbox that runs as
// another user (the Codex Windows sandbox) passes the checkout's ownership
// exemption that way, and without it Git refuses with "dubious ownership".
// The sandbox passes the checkout path and `<path>/*`; a bare `*` would trust
// every repository, including a parent one owned by another user, so it is dropped.
export function sanitizedGitEnv(env = process.env) {
  const SAFE_KEY = /^safe\.directory$/iu;
  const MAX_PAIRS = 100;
  const clean = Object.fromEntries(
    Object.entries(env).filter(([key]) => !/^GIT_/iu.test(key)),
  );
  const count = Math.min(
    Number.parseInt(env.GIT_CONFIG_COUNT ?? "", 10),
    MAX_PAIRS,
  );
  let kept = 0;
  for (let i = 0; Number.isInteger(count) && i < count; i += 1) {
    const key = env[`GIT_CONFIG_KEY_${i}`];
    const value = env[`GIT_CONFIG_VALUE_${i}`];
    if (
      typeof key !== "string" ||
      !SAFE_KEY.test(key) ||
      typeof value !== "string"
    )
      continue;
    // `*`, empty, or a filesystem root with `/*` (`/*`, `C:/*`) would trust a whole tree.
    if (/^\s*(?:[A-Za-z]:)?[\\/]*\*?\s*$/u.test(value)) continue;
    clean[`GIT_CONFIG_KEY_${kept}`] = "safe.directory";
    clean[`GIT_CONFIG_VALUE_${kept}`] = value;
    kept += 1;
  }
  if (kept) clean.GIT_CONFIG_COUNT = String(kept);
  return clean;
}
