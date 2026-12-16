import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import {
  extractJobBlocks,
  validateWorkflowText,
} from "./validate-pages-workflow.mjs";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const workflowPath = path.resolve(
  scriptDir,
  "../workflows/pages-build-deploy.yml",
);
const contractPath = path.resolve(
  scriptDir,
  "../workflows/validate-pages-contract.yml",
);
// A Windows checkout may store CRLF; the checker reads LF.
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
    {
      encoding: "utf8",
    },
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
      {
        encoding: "utf8",
      },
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

test("only push to main and a manual run may trigger it", () => {
  assertRejects(
    "on:\n  push:\n    branches: [main]",
    "on:\n  push:\n    branches: [dev]",
    "push to main",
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

test("no repository secret may be read", () => {
  assertRejects(
    "persist-credentials: false",
    "persist-credentials: false\n          token: ${{ secrets.ANY }}",
    "secrets",
  );
});

test("actions must be official and pinned to a full SHA", () => {
  // Read the current pin, so a Dependabot bump does not break this test.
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
    "    permissions:\n      contents: read\n",
    "    permissions:\n      contents: write\n",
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
    "          repository: buenhyden/blog-data\n          persist-credentials: false\n          fetch-depth: 0",
    "only this commit",
  );
  assertRejects(
    "persist-credentials: false",
    "persist-credentials: true",
    "persist credentials",
  );
});

test("build runs every build and verification step in order", () => {
  assertRejects(
    "          npm run verify:export\n",
    "",
    "npm run verify:export",
  );
  assertRejects(
    "          npm run build:ci\n          npm run build:manifest\n",
    "          npm run build:manifest\n          npm run build:ci\n",
    "out of order",
  );
});

test("the artifact boundaries stay", () => {
  assertRejects(
    "if find out -type l -print -quit",
    "if find out -type f -name x -print -quit",
    "-type l",
  );
  assertRejects('-path "*/content/*"', '-path "*/x/*"', "*/content/*");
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

test("live checks cover the routes, identity and 404, bounded and without redirects", () => {
  assertRejects('            "/tags/|ko"\n', "", "/tags/|ko");
  assertRejects(
    "definitely-missing-redesign-route",
    "missing",
    "definitely-missing-redesign-route",
  );
  assertRejects(
    "--connect-timeout 10 --max-time 30 \\\n              -H",
    "--connect-timeout 10 \\\n              -H",
    "--max-time",
  );
  assertRejects(
    "curl --silent --show-error",
    "curl -L --silent --show-error",
    "redirects",
  );
});

test("event values reach the shell only through env", () => {
  assertRejects(
    'previous_revision="${EVENT_BEFORE:-}"',
    'previous_revision="${{ github.event.before }}"',
    "through env",
  );
});

test("the contract workflow runs these tests and the checker", () => {
  const contract = read(contractPath);
  assert.match(
    contract,
    /node --test \.github\/scripts\/validate-pages-workflow\.test\.mjs/,
  );
  assert.match(
    contract,
    /node \.github\/scripts\/validate-pages-workflow\.mjs/,
  );
  assert.match(contract, /^permissions:\n {2}contents: read$/m);
});

test("the CI workflow selects checks by change, reads no secret and pins its actions", () => {
  const ci = read(path.resolve(scriptDir, "../workflows/ci.yml"));
  assert.doesNotMatch(ci, /secrets\./);
  assert.doesNotMatch(ci, /pull_request_target/);
  assert.match(ci, /^permissions:\n {2}contents: read$/m);
  for (const m of ci.matchAll(/uses:\s*([^\s#]+)/g))
    assert.match(m[1], /^actions\/[^@\s]+@[a-f0-9]{40}$/);
  assert.match(
    ci,
    /content\/\* \| config\/content\/\* \| src\/generated\/\*\) publication=true ;;/,
  );
  assert.match(ci, /if: needs\.changes\.outputs\.publication == 'true'/);
  assert.match(ci, /if: needs\.changes\.outputs\.code == 'true'/);
  assert.doesNotMatch(
    ci.replace(/^ {10}[A-Z_]+: \$\{\{[^\n]*$/gm, ""),
    /run:[^\n]*\$\{\{|^ {10}.*\$\{\{\s*github\.event/m,
  );
});

test("release and labeler workflows pin their actions and guard their tokens", () => {
  const release = read(path.resolve(scriptDir, "../workflows/release.yml"));
  assert.match(release, /^on:\n {2}push:\n {4}branches: \[main\]$/m);
  assert.match(release, /^permissions: \{\}$/m);
  assert.match(release, /^ {4}environment: production$/m);
  assert.deepEqual(
    [...release.matchAll(/secrets\.([A-Z_]+)/g)].map((m) => m[1]),
    ["RELEASE_PLEASE_TOKEN"],
  );
  const labeler = read(path.resolve(scriptDir, "../workflows/labeler.yml"));
  // The labeler must never check out or run the pull request's code.
  assert.match(labeler, /^on:\n {2}pull_request:$/m);
  assert.doesNotMatch(labeler, /actions\/checkout|run:|secrets\./);
  for (const text of [release, labeler])
    for (const m of text.matchAll(/uses:\s*([^\s#]+)/g))
      assert.match(m[1], /^[^@\s]+@[a-f0-9]{40}$/);
});
