import { posix } from "node:path";

// A temporary research request is written in English.
const SCRATCH_REQUEST =
  /^\.workspace\/topic-research\/[a-z0-9가-힣_-]+\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\/request\.prompt\.md$/u;

// An agent follows or executes these; a person reads the rest of docs/ to decide or learn.
const ENGLISH_DOCUMENTS =
  /^docs\/(?:00\.workspace\/0[3-6]\.|03\.specs\/[^/]+\/01\.tasks\/|(?:.+\/)?(?:AGENTS|CLAUDE)\.md$)/u;

/** Resolve reader-facing language from output identity, never from character ratios. */
export function resolveDocumentLanguage({ sourcePath, profile, targetPath }) {
  const target = targetPath ?? sourcePath;
  const expected = /^readme\.md$/iu.test(posix.basename(target))
    ? "ko"
    : ENGLISH_DOCUMENTS.test(target) || SCRATCH_REQUEST.test(target)
      ? "en"
      : target.startsWith("docs/")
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
