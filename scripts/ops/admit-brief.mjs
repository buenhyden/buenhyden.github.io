#!/usr/bin/env node
// Validates a brief against the current request with the shared handoff
// validator and, only on a brief-bound PASS, admits it for that request in the
// ignored session spool. Pre-edit then refuses writes once a newer request,
// correction or cancellation replaces it, or a material input changes.
// Admission records identities and hashes only; it grants no authority.
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { compareHandoffFiles } from "../../.agents/skills/context-handoff-validation/scripts/validate-handoff.mjs";
import {
  result,
  ValidationError,
} from "../../.agents/skills/context-handoff-validation/scripts/receipt-contract.mjs";
import { admitBrief } from "../lib/runtime/request-brief.mjs";
import { spoolRoot } from "../lib/runtime/session-capture.mjs";

const FLAGS = [
  "--receipt",
  "--context",
  "--repo",
  "--brief",
  "--request",
  "--request-source",
  "--handoff",
];
const EXIT = { PASS: 0, NEEDS_REVALIDATION: 3, BLOCKED: 4, INPUT_ERROR: 2 };

export function runCli(argv, { stdout = process.stdout } = {}) {
  let output;
  try {
    const options = {};
    for (let index = 0; index < argv.length; index += 2) {
      const [flag, value] = [argv[index], argv[index + 1]];
      if (
        !FLAGS.includes(flag) ||
        Object.hasOwn(options, flag) ||
        !value ||
        value.startsWith("--")
      )
        throw new ValidationError("CLI_ARGUMENTS");
      options[flag] = value;
    }
    if (
      FLAGS.slice(0, 5).some((flag) => !Object.hasOwn(options, flag)) ||
      (Object.hasOwn(options, "--handoff") &&
        options["--handoff"] !== "same-request")
    )
      throw new ValidationError("CLI_ARGUMENTS");
    const compared = compareHandoffFiles({
      receiptPath: options["--receipt"],
      contextPath: options["--context"],
      briefPath: options["--brief"],
      requestPath: options["--request"],
      requestSourcePath: options["--request-source"],
      repoRoot: options["--repo"],
    });
    output = compared.output;
    if (output.status === "PASS") {
      // Admit exactly the brief and request the validator parsed, not a second read.
      const { brief, request } = compared;
      try {
        admitBrief({
          spool: spoolRoot(options["--repo"]),
          brief,
          mutationPaths: (request.mutations ?? []).map((item) => item.path),
          handoff: options["--handoff"] === "same-request",
        });
        output = { ...output, admission: "admitted" };
      } catch (error) {
        output = result("NEEDS_REVALIDATION", [
          /^BRIEF_[A-Z_]+$/u.test(error?.message)
            ? error.message
            : "BRIEF_ADMISSION_WRITE",
        ]);
      }
    }
  } catch (error) {
    output =
      error instanceof ValidationError
        ? result(error.status, [error.code])
        : result("INPUT_ERROR", ["INPUT_OR_TOOL_ERROR"]);
  }
  stdout.write(`${JSON.stringify(output)}\n`);
  return EXIT[output.status];
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  process.exitCode = runCli(process.argv.slice(2));
