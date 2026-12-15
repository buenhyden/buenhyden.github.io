import type { UserConfig } from "@commitlint/types";
import { loadCommitMessageContract } from "./scripts/lib/git/commit-message-contract.mjs";

// Native Commitlint owns enforcement for local hooks and new-commit ranges.
const contract = loadCommitMessageContract();
const Configuration: UserConfig = {
  defaultIgnores: false,
  plugins: [
    {
      rules: {
        // The hosted range check passes each commit's author; local hooks do not.
        "message-contract": (parsed) => [
          contract.validate(parsed.raw, {
            author: process.env.COMMIT_MESSAGE_AUTHOR,
          }),
          "Message must satisfy the shared Commitlint contract",
        ],
      },
    },
  ],
  rules: { "message-contract": [2, "always"] },
};
export default Configuration;
