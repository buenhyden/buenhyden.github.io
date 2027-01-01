import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";

import { classifyChangedFiles } from "../../scripts/lib/git/pr-review-triage.mjs";
import {
  extractJobBlocks,
  validateWorkflowText,
} from "./validate-pages-workflow.mjs";

const scriptDir = import.meta.dirname;
const workflowPath = path.resolve(
  scriptDir,
  "../workflows/pages-build-deploy.yml",
);
const contractPath = path.resolve(
  scriptDir,
  "../workflows/validate-pages-contract.yml",
);
const read = (file) => fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
const workflow = read(workflowPath);

function mutate(from, to) {
  assert.ok(workflow.includes(from), `fixture must contain: ${from}`);
  return validateWorkflowText(workflow.replace(from, to));
}
function assertRejects(from, to, message) {
  const errors = mutate(from, to);
  assert.ok(
    errors.some((e) => e.includes(message)),
    `expected an error containing "${message}", got: ${errors.join(" | ") || "none"}`,
  );
}

test("the deploy workflow satisfies its contract", () => {
  assert.deepEqual(validateWorkflowText(workflow), []);
});

test("the checker reads CRLF files", () => {
  assert.deepEqual(validateWorkflowText(workflow.replace(/\n/g, "\r\n")), []);
});

test("the CLI passes on the workflow and fails on a broken copy", () => {
  const ok = spawnSync(
    process.execPath,
    [path.join(scriptDir, "validate-pages-workflow.mjs"), workflowPath],
    { encoding: "utf8" },
  );
  assert.equal(ok.status, 0, ok.stderr);
  const dir = fs.mkdtempSync(
    path.join(
      fs.realpathSync(process.env.RUNNER_TEMP ?? scriptDir),
      ".pages-contract-",
    ),
  );
  try {
    const broken = path.join(dir, "broken.yml");
    fs.writeFileSync(
      broken,
      workflow.replace("permissions: {}", "permissions: write-all"),
    );
    const bad = spawnSync(
      process.execPath,
      [path.join(scriptDir, "validate-pages-workflow.mjs"), broken],
      { encoding: "utf8" },
    );
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /deny all permissions/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("jobs are extracted in order", () => {
  assert.deepEqual(
    [...extractJobBlocks(workflow).keys()],
    ["build", "deploy", "smoke_post_deploy"],
  );
});

test("default permissions must be denied", () => {
  assertRejects(
    "permissions: {}\n\nconcurrency",
    "permissions: read-all\n\nconcurrency",
    "deny all permissions",
  );
});

test("only push to main and a manual run may trigger it, and content/** is never ignored", () => {
  assertRejects(
    "on:\n  push:\n    branches: [main]",
    "on:\n  push:\n    branches: [dev]",
    "push to main",
  );
  assertRejects(
    '      - "docs/**"',
    '      - "content/**"',
    "never exclude content/**",
  );
  assertRejects(
    "  workflow_dispatch:\n",
    "  workflow_dispatch:\n  pull_request:\n",
    "pull requests",
  );
  assertRejects(
    "  workflow_dispatch:\n",
    "  workflow_dispatch:\n    inputs:\n      x:\n        type: string\n",
    "no inputs",
  );
});

test("a running deployment is not cancelled", () => {
  assertRejects(
    "  cancel-in-progress: false",
    "  cancel-in-progress: true",
    "must not be cancelled",
  );
});

test("no repository secret may be used, and NODE_AUTH_TOKEN is only the run's own token", () => {
  assertRejects(
    "persist-credentials: false",
    "persist-credentials: false\n          token: ${{ secrets.ANY }}",
    "secrets",
  );
  assertRejects(
    "NODE_AUTH_TOKEN: ${{ github.token }}",
    'NODE_AUTH_TOKEN: "dummy"',
    "NODE_AUTH_TOKEN",
  );
  assertRejects(
    "          NODE_AUTH_TOKEN: ${{ github.token }}\n",
    "",
    "NODE_AUTH_TOKEN",
  );
  assertRejects(
    "persist-credentials: false",
    "persist-credentials: false\n          token: ${{ secrets['ANY'] }}",
    "secrets",
  );
  // The token must not reach other steps through job env or a second name.
  assertRejects(
    "          NODE_ENV: production\n",
    "          NODE_ENV: production\n          GH_TOKEN: ${{ github.token }}\n",
    "install step only",
  );
  const moved = workflow
    .replace("          NODE_AUTH_TOKEN: ${{ github.token }}\n", "")
    .replace(
      "\njobs:\n",
      "\nenv:\n  NODE_AUTH_TOKEN: ${{ github.token }}\n\njobs:\n",
    );
  assert.ok(
    validateWorkflowText(moved).some((e) => e.includes("install step only")),
  );
});

test("actions must be official and pinned to a full SHA", () => {
  const pinned = workflow.match(/actions\/checkout@[0-9a-f]{40}/u)[0];
  assertRejects(pinned, "actions/checkout@v6", "full commit SHA");
  assertRejects(
    pinned,
    pinned.replace("actions/", "someone/"),
    "official actions",
  );
});

test("each job keeps its exact permissions and order", () => {
  assertRejects(
    "    permissions:\n      contents: read\n      packages: read\n",
    "    permissions:\n      contents: read\n      packages: write\n",
    "build permissions",
  );
  assertRejects(
    "      pages: write\n      id-token: write\n",
    "      pages: write\n",
    "deploy permissions",
  );
  assertRejects(
    "    needs: deploy\n",
    "    needs: build\n",
    "smoke_post_deploy must need deploy",
  );
  assertRejects("    needs: build\n", "", "deploy must need build");
});

test("build checks out only this commit on main", () => {
  assertRejects(
    "    if: github.ref == 'refs/heads/main'\n",
    "",
    "refs/heads/main",
  );
  assertRejects(
    "          persist-credentials: false\n          fetch-depth: 0",
    "          repository: buenhyden/private-repo\n          persist-credentials: false\n          fetch-depth: 0",
    "only this commit",
  );
  assertRejects(
    "persist-credentials: false",
    "persist-credentials: true",
    "persist credentials",
  );
});

test("build refuses a checkout that is not the run's own commit", () => {
  const strict = "          set -euo pipefail\n";
  const compare =
    '          test "$(git rev-parse HEAD)" = "${BLOG_SOURCE_SHA}"\n';
  const message = "compare the checked-out commit";
  assertRejects(compare, "", message);
  assertRejects(compare, compare.replace("\n", " || true\n"), message);
  assertRejects(compare, compare.replace("test", "# test"), message);
  assertRejects(
    strict + compare,
    "          set -uo pipefail\n" + compare,
    message,
  );
  assertRejects(
    "BLOG_SOURCE_SHA: ${{ github.sha }}",
    "BLOG_SOURCE_SHA: ${{ github.ref_name }}",
    message,
  );
  assertRejects(
    compare,
    compare + "          git checkout origin/dev\n",
    message,
  );
  assertRejects(
    "      - name: Refuse hard links and record the payload\n",
    "      - name: Build again\n        run: |\n          git checkout origin/dev\n          npm run build\n\n      - name: Refuse hard links and record the payload\n",
    message,
  );
  assertRejects(
    strict + compare,
    '          BLOG_SOURCE_SHA="$(git rev-parse HEAD)"\n' + strict + compare,
    message,
  );
  const late = workflow
    .replace(compare, "")
    .replace("          npm run build\n", (line) => line + compare);
  assert.ok(late.includes(compare));
  assert.ok(validateWorkflowText(late).some((e) => e.includes(message)));
});

test("build runs build (with automatic prebuild) -> verify:export without duplicate prebuild", () => {
  assertRejects(
    "          npm run verify:export\n",
    "",
    "npm run verify:export",
  );
  assertRejects(
    "          npm run build\n          npm run verify:export\n",
    "          npm run verify:export\n          npm run build\n",
    "out of order",
  );
  assertRejects(
    "          npm run build\n",
    "          npm run prebuild\n          npm run build\n",
    "must not call npm run prebuild explicitly",
  );
});

test("the artifact boundaries and ./out upload path stay", () => {
  assertRejects(
    "          path: ./out\n",
    "          path: ./dist\n",
    "path: ./out",
  );
  assertRejects("-links +1", "-links +9", "-links +1");
  assert.ok(
    workflow.includes("find . -type f ! -path '*/.*' -print0"),
    "payload manifest must exclude hidden dotfiles dropped by upload-pages-artifact",
  );
  assertRejects(
    "sha256sum --check --strict",
    "sha256sum --check",
    "--check --strict",
  );
});

test("only build uploads and only deploy deploys", () => {
  const upload =
    "uses: actions/upload-pages-artifact@fc324d3547104276b827a68afc52ff2a11cc49c9";
  const errors = validateWorkflowText(
    workflow.replace(
      "        uses: actions/deploy-pages@",
      `        ${upload}\n        uses: actions/deploy-pages@`,
    ),
  );
  assert.ok(errors.some((e) => e.includes("only build may upload")));
  assertRejects(
    "      name: github-pages\n",
    "      name: preview\n",
    "github-pages environment",
  );
});

test("live checks cover canonical routes, feeds, identity and 404 without redirects", () => {
  assertRejects('            "/ko/archive/"\n', "", "/ko/archive/");
  assertRejects(
    "definitely-missing-redesign-route",
    "missing",
    "definitely-missing-redesign-route",
  );
  assertRejects(
    "--connect-timeout 10 --max-time 30 \\\n                -H",
    "--connect-timeout 10 \\\n                -H",
    "--max-time",
  );
  assertRejects(
    "curl --silent --show-error",
    "curl -L --silent --show-error",
    "redirects",
  );
});

test("the contract workflow runs these tests and the checker on main PRs only", () => {
  const contract = read(contractPath);
  assert.match(contract, /run: npm run test:workflows$/m);
  assert.match(contract, /^ {2}pull_request:\n {4}branches:\n {6}- main$/m);
  assert.match(contract, /^permissions:\n {2}contents: read$/m);
  assert.doesNotMatch(contract, /^ {2}push:/m);
  for (const m of contract.matchAll(/uses:\s*([^\s#]+)/g))
    assert.match(m[1], /^actions\/[^@\s]+@[a-f0-9]{40}$/);
});

test("the CI workflow routes non-duplicated 4-way tiers across dev and main, reads no secret and pins its actions", () => {
  const ci = read(path.resolve(scriptDir, "../workflows/ci.yml"));
  const pkg = JSON.parse(read(path.resolve(scriptDir, "../../package.json")));
  assert.doesNotMatch(ci, /\bsecrets\b\s*[.[]/);
  assert.doesNotMatch(ci, /pull_request_target/);
  assert.match(ci, /^permissions: \{\}\s*$/m);
  const ciJobs = extractJobBlocks(ci);
  assert.match(
    ciJobs.get("changes") ?? "",
    /^ {4}permissions:\n {6}contents: read\s*$/m,
  );
  assert.match(
    ciJobs.get("security_and_lint") ?? "",
    /^ {4}permissions:\n {6}contents: read\s*$/m,
  );
  assert.match(ciJobs.get("ci") ?? "", /^ {4}permissions: \{\}\s*$/m);
  for (const jobName of [
    "commit_and_boundary",
    "content_contracts",
    "code",
    "documents",
    "release_verification",
  ]) {
    assert.match(
      ciJobs.get(jobName) ?? "",
      /^ {4}permissions:\n {6}contents: read\n {6}packages: read\s*$/m,
    );
  }
  assert.match(ci, /branches: \[main, dev\]/);
  // Without `edited`, a pull request moved from dev to main keeps its dev result.
  for (const workflow of [ci, read(contractPath)])
    assert.match(
      workflow,
      /^ {4}types: \[opened, synchronize, reopened, edited\]$/m,
    );
  const ciUses = [...ci.matchAll(/uses:\s*([^\s#]+)/g)].map((m) => m[1]);
  assert.ok(ciUses.length > 0);
  for (const use of ciUses)
    assert.match(use, /^actions\/[^@\s]+@[a-f0-9]{40}$/);
  assert.match(ci, /\n {2}security_and_lint:\n/);
  assert.match(
    ci,
    /node scripts\/audit\/run-security-scanners\.mjs --mode pr --base "\$\{BASE_SHA\}"/,
  );
  assert.match(ci, /\[\[ "\$\{SECURITY_AND_LINT\}" == "success" \]\]/);
  // A run that skips this job blocks the merge, even after `ci` passed before.
  assert.match(ci, /\n {4}name: ci\n[\s\S]*\n {4}if: always\(\)\n/);
  assert.doesNotMatch(ci, /github\.event\.(?:action|changes)/);
  assert.match(ci, /node scripts\/lib\/git\/pr-review-triage\.mjs/);
  assert.match(ci, /PR_TITLE: \$\{\{ github\.event\.pull_request\.title \}\}/);
  assert.equal(
    (ci.match(/github\.event\.pull_request\.title/g) ?? []).length,
    1,
    "PR title must only be passed through an env variable, never interpolated in run",
  );
  assert.match(
    ci,
    /if: needs\.changes\.outputs\.is_promotion != 'true' && \(needs\.changes\.outputs\.content_config == 'true' \|\| needs\.changes\.outputs\.pins == 'true'\)/,
  );
  assert.match(
    ci,
    /if: \(needs\.changes\.outputs\.app_code == 'true' \|\| needs\.changes\.outputs\.workflows == 'true'\) && needs\.changes\.outputs\.is_promotion != 'true'/,
  );
  assert.match(ci, /if: needs\.changes\.outputs\.docs_gov == 'true'/);
  // A Dependabot pull request has no author who builds it locally.
  assert.match(
    ci,
    /if: \(needs\.changes\.outputs\.target_branch == 'main' \|\| github\.event\.pull_request\.user\.login == 'dependabot\[bot\]'\) && \(needs\.changes\.outputs\.site == 'true' \|\| needs\.changes\.outputs\.content_config == 'true'\)/,
  );
  for (const output of ["site", "pins", "base_sha"])
    assert.ok(
      ci.includes(
        `\n      ${output}: \${{ steps.classify.outputs.${output} }}\n`,
      ),
      `the changes job must export ${output}`,
    );
  assert.doesNotMatch(
    ci,
    /pull_request\.base\.sha/,
    "the event's base can be older than the base the run checks out",
  );
  assert.equal(
    ci.split("BASE_SHA: ${{ needs.changes.outputs.base_sha }}").length - 1,
    4,
  );
  assert.match(ci, /npm run format:check/);
  assert.match(
    ci,
    /HEAD_REPO: \$\{\{ github\.event\.pull_request\.head\.repo\.full_name \}\}/,
    "a fork's dev branch must not pass as a promotion",
  );
  assert.match(ci, /npm run test:coverage/);
  assert.match(
    ci,
    /node scripts\/audit\/check-diff-coverage\.mjs --base "\$\{BASE_SHA\}"/,
  );
  assert.match(
    pkg.scripts["test:coverage"],
    /tests\/unit tests\/integration \.agents\/skills --coverage/,
  );
  assert.equal(
    ci.split("npm run validate:config-contracts").length - 1,
    1,
    "content checks must run once, in content_contracts",
  );
  assert.equal(
    (ci.match(/npm run test:contracts/g) ?? []).length,
    1,
    "corpus contracts must run once in content_contracts without duplicating in code",
  );
  assert.match(ci, /validate-cross-links\.mjs/);
  assert.match(ci, /npx --no-install commitlint/);
  assert.equal(
    (ci.match(/validate:boundary/g) ?? []).length,
    1,
    "repository boundary check must run once in commit_and_boundary without duplication",
  );
  assert.doesNotMatch(
    ci,
    /^\s*npm run prebuild\s*$/m,
    "ci.yml must not invoke npm run prebuild explicitly before npm run build",
  );
});

test("the nightly security and regression workflow enforces least privilege, full SHA pins, and advisory gate", () => {
  const nightly = read(
    path.resolve(scriptDir, "../workflows/nightly-security-and-regression.yml"),
  );
  assert.match(nightly, /^permissions: \{\}\s*$/m);
  assert.doesNotMatch(nightly, /\bsecrets\b\s*[.[]/);
  assert.doesNotMatch(nightly, /pull_request_target/);
  assert.doesNotMatch(nightly, /^ {4}inputs:/m);
  assert.match(nightly, /^ {2}schedule:\n(?: {4}#.*\n)* {4}- cron: /m);
  assert.match(nightly, /^ {2}workflow_dispatch:\s*$/m);
  const nightlyJobs = extractJobBlocks(nightly);
  assert.deepEqual(
    [...nightlyJobs.keys()],
    ["security_audit", "governance_and_regression"],
  );
  assert.match(
    nightlyJobs.get("security_audit") ?? "",
    /^ {4}permissions:\n {6}contents: read\s*$/m,
  );
  assert.match(
    nightlyJobs.get("governance_and_regression") ?? "",
    /^ {4}permissions:\n {6}contents: read\n {6}packages: read\s*$/m,
  );
  assert.equal((nightly.match(/persist-credentials: false/g) ?? []).length, 2);
  assert.match(
    nightly,
    /node scripts\/audit\/check-security-advisories\.mjs --run/,
  );
  assert.match(
    nightly,
    /node scripts\/audit\/run-security-scanners\.mjs --mode full/,
  );
  const nightlyUses = [...nightly.matchAll(/uses:\s*([^\s#]+)/g)].map(
    (m) => m[1],
  );
  assert.ok(nightlyUses.length > 0);
  for (const use of nightlyUses)
    assert.match(use, /^actions\/[^@\s]+@[a-f0-9]{40}$/);
  const curls = [
    ...nightly.replace(/\\\n\s*/g, " ").matchAll(/curl\b[^\n]*/g),
  ].map((m) => m[0]);
  assert.ok(curls.length > 0);
  for (const call of curls) {
    assert.doesNotMatch(call, /\s(-L|--location)\b/);
    assert.match(call, /--max-time/);
  }
});

test("only a publication pull request leaves out the story matrix", () => {
  const ci = read(path.resolve(scriptDir, "../workflows/ci.yml"));
  assert.match(
    ci,
    /PUBLICATION: \$\{\{ needs\.changes\.outputs\.is_publication \}\}/,
    "the path gate decides, so no branch can skip both the gate and the matrix",
  );
  assert.match(
    ci,
    /is_publication: \$\{\{ steps\.classify\.outputs\.is_publication \}\}/,
  );
  assert.match(
    ci,
    /if \[\[ "\$\{PUBLICATION\}" == "true" \]\]; then\n +npm run test:e2e -- --grep-invert @story-matrix\n +else\n +npm run test:e2e\n +fi/,
  );
  const spec = read(
    path.resolve(scriptDir, "../../tests/e2e/story-and-series.spec.ts"),
  );
  assert.equal(spec.split("@story-matrix").length - 1, 1);
});

test("every tracked file that deploys is verified before it reaches main", () => {
  const ignored = [
    ...workflow
      .match(/ {4}paths-ignore:\n((?: {6}- .*\n)+)/)[1]
      .matchAll(/- "(.+)"/g),
  ].map((m) => m[1]);
  for (const pattern of ignored)
    assert.match(
      pattern,
      /^[^*]+(?:\/\*\*)?$/,
      "only exact paths or folder/**",
    );
  const isIgnored = (file) =>
    ignored.some((pattern) =>
      pattern.endsWith("/**")
        ? file.startsWith(pattern.slice(0, -2))
        : file === pattern,
    );
  const git = spawnSync("git", ["ls-files", "-z"], {
    cwd: path.resolve(scriptDir, "../.."),
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  assert.equal(git.status, 0, git.stderr);
  const files = git.stdout.split("\0").filter(Boolean);
  assert.ok(files.includes("package.json"));
  const unverified = files.filter((file) => {
    if (isIgnored(file)) return false;
    const { site, content_config } = classifyChangedFiles([file]);
    return !site && !content_config;
  });
  assert.deepEqual(unverified, []);
});

test("release and labeler workflows pin their actions and guard their tokens", () => {
  const release = read(path.resolve(scriptDir, "../workflows/release.yml"));
  assert.match(
    release,
    /^on:\n {2}push:\n {4}branches: \[main\]\n {2}workflow_dispatch:\n\n/m,
  );
  assert.match(release, /^ {4}if: github\.ref == 'refs\/heads\/main'$/m);
  assert.match(release, /^ {10}target-branch: dev$/m);
  assert.match(
    release,
    /^ {10}skip-github-release: \$\{\{ steps\.version\.outputs\.tagged \}\}$/m,
  );
  assert.match(release, /^permissions: \{\}$/m);
  // Release Please writes with its own token; the default token only reads.
  assert.match(release, /^ {4}permissions:\n {6}contents: read\n {4}steps:$/m);
  // Per ref: a run from another branch must not replace a waiting release.
  assert.match(release, /^ {2}group: release-please-\$\{\{ github\.ref \}\}$/m);
  assert.match(release, /^ {4}environment: production$/m);
  assert.deepEqual(
    [...release.matchAll(/secrets\.([A-Z_]+)/g)].map((m) => m[1]),
    ["RELEASE_PLEASE_TOKEN"],
  );
  const labeler = read(path.resolve(scriptDir, "../workflows/labeler.yml"));
  assert.match(labeler, /^on:\n {2}pull_request:$/m);
  assert.doesNotMatch(labeler, /actions\/checkout|run:|secrets\./);
  const labelerConfig = read(path.resolve(scriptDir, "../labeler.yml"));
  assert.match(
    labelerConfig,
    /"publication":\n {2}- head-branch: \["\^publication\/\.\*"\]/m,
    "publication label must match publication/* branches, not taxonomy edits",
  );
  assert.match(
    labelerConfig,
    /"promotion":\n {2}- head-branch: \["\^dev\$"\]/m,
  );
  assert.match(
    labelerConfig,
    /"risk: high":\n {2}- head-branch: \["\^publication\/\.\*", "\^hotfix\/\.\*"\]\n {2}- changed-files:/,
  );
  for (const text of [release, labeler])
    for (const m of text.matchAll(/uses:\s*([^\s#]+)/g))
      assert.match(m[1], /^[^@\s]+@[a-f0-9]{40}$/);
});

test("a release is cut only for a version on main that has no tag", () => {
  const release = read(path.resolve(scriptDir, "../workflows/release.yml"));
  const script = release
    .match(/id: version\n[\s\S]*?run: \|\n((?: {10}.*\n|\n)+)/)?.[1]
    .replace(/^ {10}/gm, "");
  assert.ok(script, "release.yml needs the version step");
  assert.ok(
    release.indexOf("id: version") < release.indexOf("release-please-action@"),
    "the tag check must run before Release Please",
  );
  // A failed lookup must stop the job, not leave the condition empty.
  assert.doesNotMatch(release, /continue-on-error/);
  // The step spells out the tag that this configuration makes Release Please use.
  const config = JSON.parse(
    read(path.resolve(scriptDir, "../../release-please-config.json")),
  );
  assert.equal(config.packages["."]["package-name"], "buenhyden.github.io");
  for (const key of [
    "component",
    "include-component-in-tag",
    "include-v-in-tag",
    "tag-separator",
  ])
    for (const level of [config, config.packages["."]])
      assert.ok(!(key in level), `${key} changes the tag name`);
  // Windows bash has no /dev/stdout, so the run prints what it would record.
  const toOutput = ' >> "${GITHUB_OUTPUT}"';
  assert.ok(script.includes(toOutput));
  // The stub answers the version, then the tag lookup; FAIL breaks the lookup.
  const run = (tagRef, fail = "") =>
    spawnSync(
      "bash",
      [
        "-c",
        `set -eo pipefail
gh() {
  case "$2" in
    "repos/o/r/contents/.release-please-manifest.json?ref=abc") echo 1.2.3 ;;
    "repos/o/r/git/matching-refs/tags/buenhyden.github.io-v1.2.3")
      [ -z "${fail}" ] || return 1
      echo "${tagRef}" ;;
    *) return 2 ;;
  esac
}
GITHUB_REPOSITORY=o/r GITHUB_SHA=abc
${script.replace(toOutput, "")}`,
      ],
      { encoding: "utf8" },
    );
  assert.match(
    run("refs/tags/buenhyden.github.io-v1.2.3").stdout,
    /^tagged=true$/m,
  );
  assert.match(run("").stdout, /^tagged=false$/m);
  // 1.2.30 shares the prefix but is another version.
  assert.match(
    run("refs/tags/buenhyden.github.io-v1.2.30").stdout,
    /^tagged=false$/m,
  );
  const failed = run("", "yes");
  assert.notEqual(failed.status, 0);
  assert.doesNotMatch(failed.stdout, /tagged=/);
});
