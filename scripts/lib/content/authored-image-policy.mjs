const scheme = /^([a-z][a-z0-9+.-]*):/iu;
const encodedByte = /%[a-f0-9]{2}/iu;
const invalidEscape = /%(?![a-f0-9]{2})/iu;

const hasControl = (value) => Array.from(value).some(character =>
  character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127,
);

function invalidSource() {
  throw new TypeError("Unsupported authored image source");
}

function checkedNetworkSource(value, relative = false) {
  if (!relative && !/^https?:\/\//iu.test(value)) invalidSource();
  let url;
  try {
    url = new URL(value, relative ? "https://image.invalid" : undefined);
  } catch {
    return invalidSource();
  }
  if (!/^https?:$/u.test(url.protocol) || !url.hostname || url.username || url.password)
    invalidSource();
}

/** Syntax-only image URI boundary; local filesystem containment stays with its resolver. */
export function assertAuthoredImageSource(value) {
  if (
    typeof value !== "string" || !value || value !== value.trim() ||
    hasControl(value) || value.includes("\\") || invalidEscape.test(value)
  ) invalidSource();

  const rawScheme = scheme.exec(value)?.[1].toLowerCase();
  if (rawScheme === "data") {
    const data = /^data:image\/(png|jpeg|gif|webp|avif)(;base64)?,(.+)$/iu.exec(value);
    if (!data) invalidSource();
    if (data[2] && (!/^[a-z0-9+/]*={0,2}$/iu.test(data[3]) || data[3].length % 4 === 1))
      invalidSource();
    return value;
  }

  try {
    decodeURIComponent(value);
  } catch {
    return invalidSource();
  }

  let decoded = value.normalize("NFKC");
  for (let depth = 0; depth < 5 && encodedByte.test(decoded); depth++) {
    // Inspect reserved ASCII bytes without reinterpreting UTF-8 filenames or
    // a legitimate encoded percent sign as a second malformed URI.
    decoded = decoded.replace(/%([a-f0-9]{2})/giu, (_match, byte) =>
      String.fromCharCode(Number.parseInt(byte, 16)),
    ).normalize("NFKC");
    if (hasControl(decoded) || decoded.includes("\\")) invalidSource();
    if (depth === 4 && encodedByte.test(decoded)) invalidSource();
  }
  const decodedScheme = scheme.exec(decoded)?.[1].toLowerCase();
  if (decodedScheme !== rawScheme) invalidSource();
  if (decoded.startsWith("/") && !value.startsWith("/")) invalidSource();
  if (rawScheme) {
    if (rawScheme !== "http" && rawScheme !== "https") invalidSource();
    checkedNetworkSource(value);
  } else if (value.startsWith("//")) {
    if (value.startsWith("///")) invalidSource();
    checkedNetworkSource(value, true);
  } else if (decoded.split(/[?#]/u)[0].includes(":")) {
    invalidSource();
  }
  return value;
}
