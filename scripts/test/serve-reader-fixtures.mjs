import { runProfileInWorkspace } from "../build/run-content-profile.mjs";
import { prepareReaderFixtures } from "../../tests/fixtures/reader-corpus.mjs";

const [flag, port] = process.argv.slice(2);
if (
  flag !== "--port" ||
  !/^\d+$/.test(port ?? "") ||
  Number(port) < 1 ||
  Number(port) > 65535
) {
  throw new Error("Reader fixture server requires --port <1..65535>");
}
const fixture = prepareReaderFixtures();
console.log(
  "[reader-fixtures] Synthetic draft corpus prepared; canonical content and production export are unchanged.",
);
const result = runProfileInWorkspace({
  profile: "development",
  command: [
    "next",
    "dev",
    "--webpack",
    "--hostname",
    "127.0.0.1",
    "--port",
    port,
  ],
  env: {
    ...process.env,
    BLOG_ENV: "development",
    CONTENT_ROOT: fixture.contentRoot,
  },
});
process.exitCode = result.status;
