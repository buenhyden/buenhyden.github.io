#!/usr/bin/env node
import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import process from "node:process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  declaredPaths,
  result,
  safePath,
  validateInputs,
  validateReceipt,
  ValidationError,
} from "./receipt-contract.mjs";
import { inspectRepository } from "./repository-snapshot.mjs";
import { validateBrief } from "./brief-contract.mjs";

export const MAX_INPUT_BYTES = 1048576;
const EXIT = { PASS: 0, NEEDS_REVALIDATION: 3, BLOCKED: 4, INPUT_ERROR: 2 };
function safeInputPath(value) {
  const root = path.parse(value).root;
  if (process.platform === "win32" && !/^[A-Za-z]:[\\/]$/u.test(root))
    return false;
  return safePath(
    value.slice(root.length).split(path.sep).filter(Boolean).join("/"),
  );
}
function readInput(input) {
  const { bytes, resolved } = readBytes(input);
  try {
    return { value: JSON.parse(bytes.toString("utf8")), resolved };
  } catch {
    throw new ValidationError("INPUT_JSON");
  }
}
function readBytes(input) {
  let fd;
  try {
    const requested = path.resolve(input);
    if (!safeInputPath(requested))
      throw new ValidationError("PRIVATE_INPUT_PATH", "BLOCKED");
    const resolved = fs.realpathSync(requested);
    if (!safeInputPath(resolved))
      throw new ValidationError("PRIVATE_INPUT_PATH", "BLOCKED");
    fd = fs.openSync(
      resolved,
      fs.constants.O_RDONLY | fs.constants.O_NONBLOCK | fs.constants.O_NOFOLLOW,
    );
    const stat = fs.fstatSync(fd);
    if (!stat.isFile()) throw new ValidationError("INPUT_FILE_KIND");
    if (stat.size > MAX_INPUT_BYTES)
      throw new ValidationError("INPUT_TOO_LARGE");
    const buffer = Buffer.alloc(MAX_INPUT_BYTES + 1);
    let size = 0;
    while (size < buffer.length) {
      const count = fs.readSync(fd, buffer, size, buffer.length - size, null);
      if (!count) break;
      size += count;
    }
    if (size > MAX_INPUT_BYTES) throw new ValidationError("INPUT_TOO_LARGE");
    return { bytes: buffer.subarray(0, size), resolved };
  } catch (error) {
    if (error instanceof ValidationError) throw error;
    throw new ValidationError("INPUT_ACCESS");
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
}
export function compareHandoffFiles({
  receiptPath,
  contextPath,
  briefPath,
  requestPath,
  requestSourcePath,
  repoRoot,
  gitExecutable,
}) {
  if (
    (briefPath === undefined) !== (requestPath === undefined) ||
    (requestSourcePath !== undefined && briefPath === undefined)
  )
    throw new ValidationError("CLI_ARGUMENTS");
  const receiptInput = readInput(receiptPath);
  const contextInput = readInput(contextPath);
  if (receiptInput.resolved === contextInput.resolved)
    throw new ValidationError("CONTEXT_NOT_INDEPENDENT");
  const receipt = receiptInput.value;
  const context = contextInput.value;
  validateInputs(receipt, context);
  let request;
  let briefValue;
  let requestSource;
  if (briefPath !== undefined) {
    const brief = readInput(briefPath);
    briefValue = brief.value;
    const requestInput = readInput(requestPath);
    const source =
      requestSourcePath === undefined
        ? undefined
        : readBytes(requestSourcePath);
    const inputs = [receiptInput, contextInput, brief, requestInput];
    if (source) inputs.push(source);
    if (new Set(inputs.map(({ resolved }) => resolved)).size !== inputs.length)
      throw new ValidationError("CONTEXT_NOT_INDEPENDENT");
    request = requestInput.value;
    validateBrief(brief.value, request, receipt, context);
    // A brief and a request written by the same author prove nothing by
    // agreeing. Only the caller's authoritative instruction bytes, hashed
    // here, bind the request digest to a real source.
    if (source) {
      const digest = createHash("sha256").update(source.bytes).digest("hex");
      if (digest !== request.request_digest)
        throw new ValidationError("BRIEF_REQUEST_SOURCE", "NEEDS_REVALIDATION");
      requestSource = "digest-verified";
    } else requestSource = "caller-asserted";
  }
  if (declaredPaths(receipt, context).some((item) => !safePath(item)))
    throw new ValidationError("PRIVATE_OR_UNSAFE_PATH", "BLOCKED");
  if (
    !receipt.redaction.complete ||
    receipt.redaction.classification === "private" ||
    !context.allowed_classifications.includes(receipt.redaction.classification)
  )
    throw new ValidationError("PRIVATE_INPUT", "BLOCKED");
  const paths = [
    ...new Set(
      [...receipt.files, ...receipt.checks.flatMap((check) => check.files)].map(
        (file) => file.path,
      ),
    ),
  ];
  if (
    paths.some(
      (file) =>
        ![...receipt.ownership.read, ...receipt.ownership.write].includes(
          file,
        ) ||
        ![...context.ownership.read, ...context.ownership.write].includes(file),
    )
  )
    throw new ValidationError("OWNERSHIP_MISMATCH", "BLOCKED");
  const current = inspectRepository({
    repoRoot,
    paths,
    gitExecutable,
  });
  const output = validateReceipt({ receipt, context, current });
  if (requestSource) output.request_source = requestSource;
  return { output, receipt, context, request, brief: briefValue };
}
export async function runCli(
  argv,
  { stdout = process.stdout, stderr = process.stderr } = {},
) {
  // stderr is an injected stream for the public interface; no raw errors or input
  // values are emitted to either stream.
  void stderr;
  try {
    if (argv.length === 1 && argv[0] === "--help") {
      stdout.write(
        "Usage: validate-handoff.mjs --receipt <json> --context <json> --repo <directory> [--brief <json> --request <json> [--request-source <file>]] [--git-executable <absolute git> --git-sha256 <sha256>]\nRead-only comparison; recorded commands are never executed.\n--request-source hashes the authoritative instruction against request_digest; without it the result reports request_source caller-asserted.\n",
      );
      return 0;
    }
    const options = {};
    for (let index = 0; index < argv.length; index += 2) {
      const flag = argv[index];
      const value = argv[index + 1];
      if (
        ![
          "--receipt",
          "--context",
          "--repo",
          "--brief",
          "--request",
          "--request-source",
          "--git-executable",
          "--git-sha256",
        ].includes(flag) ||
        Object.hasOwn(options, flag) ||
        typeof value !== "string" ||
        !value ||
        value.startsWith("--")
      )
        throw new ValidationError("CLI_ARGUMENTS");
      options[flag] = value;
    }
    const hasGitPath = Object.hasOwn(options, "--git-executable");
    const hasGitHash = Object.hasOwn(options, "--git-sha256");
    const hasBrief = Object.hasOwn(options, "--brief");
    if (
      !["--receipt", "--context", "--repo"].every((flag) =>
        Object.hasOwn(options, flag),
      ) ||
      hasGitPath !== hasGitHash ||
      hasBrief !== Object.hasOwn(options, "--request")
    )
      throw new ValidationError("CLI_ARGUMENTS");
    const { output } = compareHandoffFiles({
      receiptPath: options["--receipt"],
      contextPath: options["--context"],
      briefPath: options["--brief"],
      requestPath: options["--request"],
      requestSourcePath: options["--request-source"],
      repoRoot: options["--repo"],
      gitExecutable: hasGitPath
        ? { path: options["--git-executable"], sha256: options["--git-sha256"] }
        : undefined,
    });
    stdout.write(`${JSON.stringify(output)}\n`);
    return EXIT[output.status];
  } catch (error) {
    const output =
      error instanceof ValidationError
        ? result(error.status, [error.code])
        : result("INPUT_ERROR", ["INPUT_OR_TOOL_ERROR"]);
    stdout.write(`${JSON.stringify(output)}\n`);
    return EXIT[output.status];
  }
}
if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  process.exitCode = await runCli(process.argv.slice(2));
