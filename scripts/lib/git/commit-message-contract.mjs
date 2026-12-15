// Shared implementation of the native Commitlint message rule.
export const commitTypes = Object.freeze([
  "feat",
  "fix",
  "refactor",
  "style",
  "docs",
  "test",
  "build",
  "ci",
  "perf",
  "revert",
  "chore",
  "release",
  "deps",
]);
const patternSource =
  "^(?:(?=[^\\r\\n]{1,__MAX__}(?:\\r?\\n|$))(?:__TYPES__)(?:\\([^()\\r\\n]+\\))?!?: (?!\\.(?:\\r?\\n|$))[^\\t-\\r\\x1c-\\x1f \\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\r\\n](?:[^\\r\\n]*[^\\t-\\r\\x1c-\\x1f \\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000.\\r\\n])?|Merge (?:branch|remote-tracking branch|tag) '[^'\\r\\n]+'(?: into [^\\r\\n]+)?|Merge pull request #[0-9]+ from [^\\r\\n]+|Merge branches '[^'\\r\\n]+'(?:, '[^'\\r\\n]+')*(?: and '[^'\\r\\n]+')?(?: into [^\\r\\n]+)?|Revert \"[^\"\\r\\n]+\")(?:\\r?\\n\\r?\\n(?:(?:BREAKING(?: CHANGE|-CHANGE):|[A-Za-z][A-Za-z-]*(?:: | #))[\\s\\S]*|(?!(?:BREAKING(?: CHANGE|-CHANGE):|[A-Za-z][A-Za-z-]*(?:: | #)))[^\\r\\n]*(?:\\r?\\n(?!(?:BREAKING(?: CHANGE|-CHANGE):|[A-Za-z][A-Za-z-]*(?:: | #)))[^\\r\\n]*)*(?:\\r?\\n\\r?\\n(?:BREAKING(?: CHANGE|-CHANGE):|[A-Za-z][A-Za-z-]*(?:: | #))[\\s\\S]*)?))?$(?![\\s\\S])".replace(
    "__TYPES__",
    commitTypes.join("|"),
  );
const pattern = new RegExp(patternSource.replace("__MAX__", "75"), "u");
// Dependabot writes its own grouped-update headers, which can pass 75
// characters. Only that length limit is lifted for its exact identity; every
// other rule still applies. The author is commit metadata the hosted check
// reads, not proof of origin, and the exemption grants nothing else.
const DEPENDABOT =
  "dependabot[bot] <49699333+dependabot[bot]@users.noreply.github.com>";
const botPattern = new RegExp(patternSource.replace("__MAX__", "200"), "u");
const stripPattern = new RegExp(
  // eslint-disable-next-line no-control-regex -- Preserve the original Python whitespace boundary, including U+001C–U+001F.
  "^[\\t-\\r\\x1c-\\x1f \\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000]+|[\\t-\\r\\x1c-\\x1f \\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000]+$",
  "gu",
);

// Preserve Git comment/scissors cleanup and CRLF handling.
function normalizeCommitMessage(message) {
  const lines = [];
  for (const line of message.replace(/\r\n/g, "\n").split("\n")) {
    if (line.includes("# ------------------------ >8 ------------------------"))
      break;
    if (!line.startsWith("#")) lines.push(line);
  }
  return lines.join("\n").replace(stripPattern, "");
}

export function loadCommitMessageContract() {
  return {
    validate: (message, { author } = {}) =>
      (String(author ?? "").trim() === DEPENDABOT ? botPattern : pattern).test(
        normalizeCommitMessage(message),
      ),
  };
}
