import { posix } from "node:path";

// Vault notes default to Korean; a temporary research request is written in English.
const VAULT_ROOT =
  /^(?:10_Inbox|20_ZK|30_PARA|40_Journal|50_Calendar|60_Assets)\//u;
const SCRATCH_REQUEST =
  /^\.workspace\/topic-research\/[a-z0-9가-힣_-]+\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\/request\.prompt\.md$/u;

// Migrated operator documents that keep their Korean prose under an English folder profile.
const KOREAN_WORKSPACE_DOCUMENTS = new Set([
  "docs/00.workspace/03.process/0006-git-workflow.md",
  "docs/00.workspace/04.quality/0001-validation.md",
  "docs/00.workspace/05.environment/0002-environment-charter.md",
]);

/** Resolve reader-facing language from output identity, never from character ratios. */
export function resolveDocumentLanguage({ sourcePath, profile, targetPath }) {
  const target = targetPath ?? sourcePath;
  if (KOREAN_WORKSPACE_DOCUMENTS.has(target)) return "ko";
  const expected = /^readme\.md$/iu.test(posix.basename(target))
    ? "ko"
    : target.startsWith("docs/05.operations/") ||
        // An operations-role document kept in the workspace keeps its Korean prose.
        (target.startsWith("docs/00.workspace/") &&
          profile?.id?.startsWith("operation/"))
      ? "ko"
      : target.startsWith("docs/")
        ? "en"
        : SCRATCH_REQUEST.test(target)
          ? "en"
          : VAULT_ROOT.test(target)
            ? "ko"
            : null;
  const declared = profile?.language?.prose;
  if (declared !== undefined && !["ko", "en"].includes(declared)) {
    throw new Error(`Invalid document language for ${target}`);
  }
  if (expected && declared && expected !== declared) {
    throw new Error(
      `Document language ${declared} contradicts ${expected} for ${target}`,
    );
  }
  return expected ?? declared ?? null;
}
