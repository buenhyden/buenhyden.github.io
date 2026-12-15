import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { WEB_ROOT } from "../../../../scripts/lib/workspace/repository-layout.mjs";
const require = createRequire(path.join(WEB_ROOT, "package.json"));
const sharp = require("sharp");

/** Synthetic approval data only; never written to the live build input. */
export async function currentMediaFixture(
  imagesRoot,
  { width = 120, height = 80 } = {},
) {
  const source = "editorial/fixture.png";
  const absolute = path.join(imagesRoot, source);
  fs.mkdirSync(path.dirname(absolute), { recursive: true });
  const bytes = await sharp({
    create: { width, height, channels: 3, background: "#467ab2" },
  })
    .png({ palette: false })
    .toBuffer();
  fs.writeFileSync(absolute, bytes);
  return {
    status: "approved",
    source,
    src: "/images/current/fixture.webp",
    sourceSha256: crypto.createHash("sha256").update(bytes).digest("hex"),
    identity: {
      sourceIdentity: "entries/private-source-canary/index.md",
      locale: "en",
      form: "essay",
      role: "personal",
      primaryArea: null,
      domain: "life",
      surface: "home",
    },
    rightsRef: "fixture:private-rights-canary",
    semanticRef: "fixture:private-semantic-canary",
    alt: "A notebook field sketch",
    semanticRole: "informative",
  };
}

export function seededHighEntropyBytes(length) {
  let state = 0x9e3779b9;
  const bytes = Buffer.allocUnsafe(length);
  for (let index = 0; index < length; index += 1) {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    bytes[index] = state & 0xff;
  }
  return bytes;
}
