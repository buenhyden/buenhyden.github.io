#!/usr/bin/env node
// Contract for .github/workflows/pages-build-deploy.yml:
// - Self-contained Next.js static export (`./out`) using `@buenhyden/design-system` from GitHub Packages
// - No repository secrets, no private repo clone. NODE_AUTH_TOKEN is only the run's own `github.token`
// - Official actions/* pinned to full 40-char commit SHAs
// - Least-privilege permissions per job (`build`: contents: read, packages: read; `deploy`: pages/id-token; `smoke_post_deploy`: {})
// - Refuses to build unless the checked-out commit equals the run's own `github.sha`
// - Runs `npm run build` (which triggers `prebuild` once) -> `npm run verify:export` in order
// - Skips non-site docs/governance pushes via `paths-ignore` without ever ignoring `content/**`
// - Uploads `./out` directly via `actions/upload-pages-artifact` and verifies live routes + 404.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const FULL_SHA_ACTION = /^[^@\s]+@[a-f0-9]{40}$/;
const EXPECTED_JOB_PERMISSIONS = new Map([
  [
    "build",
    new Map([
      ["contents", "read"],
      ["packages", "read"],
    ]),
  ],
  [
    "deploy",
    new Map([
      ["pages", "write"],
      ["id-token", "write"],
    ]),
  ],
  ["smoke_post_deploy", new Map()],
]);
const EXPECTED_JOB_NEEDS = new Map([
  ["build", null],
  ["deploy", "build"],
  ["smoke_post_deploy", "deploy"],
]);
const BUILD_COMMANDS = [
  "npm ci --no-audit --no-fund",
  "npm run build",
  "npm run verify:export",
];
const ARTIFACT_BOUNDARIES = [
  "test -f out/.nojekyll",
  "test -f out/404.html",
  '-name ".git" -o -name ".github" -o -name "*.pem" -o -name "*.key"',
  '-path "out/content/*" -o -name "*.md"',
  "-type l",
  "-links +1",
  "path: ./out",
  "sha256sum --check --strict",
];
const SMOKE_ROUTES = [
  "/",
  "/ko/",
  "/en/",
  "/ko/archive/",
  "/en/archive/",
  "/ko/pages/about/",
  "/en/pages/about/",
  "/ko/pages/projects/",
  "/ko/pages/skills/",
  "/ko/privacy/",
];

const normalize = (text) => text.replace(/\r\n/g, "\n");

/** Top-level job blocks by id, each from its `  <id>:` line to the next. */
export function extractJobBlocks(text) {
  const jobsAt = text.indexOf("\njobs:\n");
  if (jobsAt === -1) return new Map();
  const body = text.slice(jobsAt + "\njobs:\n".length);
  const blocks = new Map();
  const re = /^ {2}([A-Za-z0-9_-]+):\s*$/gm;
  const marks = [...body.matchAll(re)];
  marks.forEach((m, i) => {
    const end = i + 1 < marks.length ? marks[i + 1].index : body.length;
    blocks.set(m[1], body.slice(m.index, end));
  });
  return blocks;
}

function readPermissions(block) {
  const inline = block.match(/^ {4}permissions:\s*\{\}\s*$/m);
  if (inline) return new Map();
  const at = block.match(
    /^ {4}permissions:\s*\n((?: {6}[a-z-]+:\s*[a-z]+\s*\n)+)/m,
  );
  if (!at) return null;
  return new Map(
    [...at[1].matchAll(/^ {6}([a-z-]+):\s*([a-z]+)/gm)].map((m) => [
      m[1],
      m[2],
    ]),
  );
}

const sameMap = (a, b) =>
  a && a.size === b.size && [...b].every(([k, v]) => a.get(k) === v);

/** `run:` block bodies, so expression checks look only at shell text. */
function runBlocks(text) {
  const out = [];
  const re = /^( +)run: \|\n((?:\1 {2}.*\n|\s*\n)*)/gm;
  for (const m of text.matchAll(re)) out.push(m[2]);
  for (const m of text.matchAll(/^ +run: (?!\|)(.+)$/gm)) out.push(m[1]);
  return out;
}

export function validateWorkflowText(raw) {
  const text = normalize(raw);
  const errors = [];

  if (!/^permissions: \{\}\s*$/m.test(text))
    errors.push(
      "workflow must deny all permissions by default (permissions: {})",
    );

  const on = text.slice(
    text.indexOf("\non:\n"),
    text.indexOf("\npermissions:"),
  );
  if (!/^ {2}push:\n {4}branches: \[main\]\s*$/m.test(on))
    errors.push("workflow must run on push to main");
  if (/^\s*-\s*["']?(?:content\/|\*\*\/\*\.md)/m.test(on))
    errors.push(
      "push paths-ignore must never exclude content/** or all markdown files",
    );
  if (!/^ {2}workflow_dispatch:\s*$/m.test(on))
    errors.push("workflow must allow a manual run");
  if (
    /^ {2}(pull_request|pull_request_target|repository_dispatch|workflow_run):/m.test(
      on,
    )
  )
    errors.push(
      "workflow must not run on pull requests or other repositories' events",
    );
  if (/^ {4}inputs:/m.test(on)) errors.push("manual run must take no inputs");
  if (!/^ {2}cancel-in-progress: false$/m.test(text))
    errors.push("a running deployment must not be cancelled");

  if (/\bsecrets\b\s*[.[]/.test(text))
    errors.push("workflow must not read repository secrets");
  const install =
    text.match(/^ {6}- name: Install dependencies\n(?: {8}.*\n)*/m)?.[0] ?? "";
  const tokenUses = text.match(/github\.token|GITHUB_TOKEN/g) ?? [];
  if (
    !install.includes("\n          NODE_AUTH_TOKEN: ${{ github.token }}\n") ||
    (text.match(/NODE_AUTH_TOKEN/g) ?? []).length !== 1 ||
    tokenUses.length !== 1
  )
    errors.push(
      "NODE_AUTH_TOKEN must be set once, to the run's own github.token, on the install step only",
    );

  const uses = [...text.matchAll(/uses:\s*([^\s#]+)/g)].map((m) => m[1]);
  if (uses.length === 0)
    errors.push("workflow must use pinned official actions");
  for (const use of uses) {
    if (!FULL_SHA_ACTION.test(use))
      errors.push(`action is not pinned to a full commit SHA: ${use}`);
    if (!use.startsWith("actions/"))
      errors.push(`only official actions/* may be used: ${use}`);
  }

  const jobs = extractJobBlocks(text);
  const ids = [...jobs.keys()];
  const expectedIds = [...EXPECTED_JOB_PERMISSIONS.keys()];
  if (ids.join(",") !== expectedIds.join(","))
    errors.push(`job ids must be exactly ${expectedIds.join(", ")}`);
  for (const [id, expected] of EXPECTED_JOB_PERMISSIONS) {
    const block = jobs.get(id);
    if (!block) continue;
    if (!sameMap(readPermissions(block), expected))
      errors.push(
        `${id} permissions must be exactly ${[...expected].map(([k, v]) => `${k}: ${v}`).join(", ") || "{}"}`,
      );
    const needs = block.match(/^ {4}needs:\s*(\S+)\s*$/m)?.[1] ?? null;
    if (needs !== EXPECTED_JOB_NEEDS.get(id))
      errors.push(`${id} must need ${EXPECTED_JOB_NEEDS.get(id) ?? "nothing"}`);
    if (/continue-on-error:\s*true/.test(block))
      errors.push(`${id} must retain default failure propagation`);
  }

  const build = jobs.get("build") ?? "";
  if (!/^ {4}if: github\.ref == 'refs\/heads\/main'\s*$/m.test(build))
    errors.push("build must run only on refs/heads/main");
  if (/^ {10}repository:/m.test(build) || /^ {10}ref:/m.test(build))
    errors.push("build must check out only this commit");
  const buildStep =
    build
      .split(/^ {6}- /m)
      .find((step) => /^ {10}npm run build$/m.test(step)) ?? "";
  // The comparison stops the step only under `set -e` and with nothing after it
  // on its line. Only comments may stand between it and the single build command,
  // so no command can switch the commit in between.
  if (
    !/^ {10}BLOG_SOURCE_SHA: \$\{\{ github\.sha \}\}$/m.test(buildStep) ||
    !/^ {8}run: \|\n {10}set -euo pipefail\n {10}test "\$\(git rev-parse HEAD\)" = "\$\{BLOG_SOURCE_SHA\}"\n(?: {10}#.*\n)* {10}npm run build$/m.test(
      buildStep,
    ) ||
    (build.match(/\bnpm run build\b/g) ?? []).length !== 1
  )
    errors.push(
      "build must compare the checked-out commit with github.sha before npm run build",
    );
  if (!/persist-credentials: false/.test(build))
    errors.push("checkout must not persist credentials");
  if (/^\s*npm run prebuild\s*$/m.test(build))
    errors.push(
      "build must not call npm run prebuild explicitly before npm run build (npm runs prebuild automatically)",
    );
  let last = -1;
  for (const command of BUILD_COMMANDS) {
    const at = build.indexOf(command);
    if (at === -1) errors.push(`build is missing ${command}`);
    else if (at < last)
      errors.push(`build commands out of order at ${command}`);
    else last = at;
  }
  for (const boundary of ARTIFACT_BOUNDARIES)
    if (!build.includes(boundary))
      errors.push(`missing artifact boundary: ${boundary}`);

  const uploads = ids.filter((id) =>
    jobs.get(id).includes("actions/upload-pages-artifact@"),
  );
  if (uploads.join(",") !== "build")
    errors.push("only build may upload the Pages artifact");
  const deploys = ids.filter((id) =>
    jobs.get(id).includes("actions/deploy-pages@"),
  );
  if (deploys.join(",") !== "deploy")
    errors.push("only deploy may invoke actions/deploy-pages");
  if (!/^ {6}name: github-pages\s*$/m.test(jobs.get("deploy") ?? ""))
    errors.push("deploy must use the github-pages environment");

  const smoke = jobs.get("smoke_post_deploy") ?? "";
  for (const route of SMOKE_ROUTES)
    if (!smoke.includes(`"${route}"`))
      errors.push(`missing live route: ${route}`);
  for (const snippet of [
    "/rss.ko.xml",
    "/rss.en.xml",
    "/sitemap.xml",
    "data-site-signature",
    "data-source-sha",
    "definitely-missing-redesign-route",
    '== "404"',
  ])
    if (!smoke.includes(snippet))
      errors.push(`missing live identity boundary: ${snippet}`);
  for (const call of smoke.replace(/\\\n\s*/g, " ").matchAll(/curl\b[^\n]*/g)) {
    if (/\s(-L|--location)\b/.test(call[0]))
      errors.push("live requests must not follow redirects");
    if (!/--max-time/.test(call[0]))
      errors.push("every live request must be bounded with --max-time");
  }

  for (const body of runBlocks(text))
    if (/\$\{\{\s*(github\.event|inputs)\./.test(body))
      errors.push(
        "event or input values must reach shell through env, not ${{ }} in run",
      );

  return errors;
}

export function validateWorkflowFile(workflowPath) {
  return validateWorkflowText(fs.readFileSync(workflowPath, "utf8"));
}

function main() {
  const scriptDir = path.dirname(fileURLToPath(import.meta.url));
  const workflowPath = path.resolve(
    process.argv[2] ??
      path.resolve(scriptDir, "../workflows/pages-build-deploy.yml"),
  );
  const errors = validateWorkflowFile(workflowPath);
  if (errors.length > 0) {
    for (const error of errors) console.error(`${workflowPath}: ${error}`);
    process.exit(1);
  }
  console.log(`Pages workflow policy: PASS (${workflowPath})`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
