export function decodeDocumentPath(value, errors = []) {
  for (let i = 0; i < 8; i += 1) {
    let decoded;
    try {
      decoded = decodeURIComponent(value);
    } catch {
      decoded = value.replace(/%[0-9a-f]{2}/giu, (part) =>
        String.fromCharCode(Number.parseInt(part.slice(1), 16)),
      );
    }
    if (decoded === value) return value;
    value = decoded;
  }
  if (/%[a-f0-9]{2}/iu.test(value))
    errors.push("Link encoding exceeds the supported normalization depth");
  return value;
}

export function parseRepositoryIdentity(remote) {
  if (!remote.includes("://")) {
    const match = /(?:[^@]+@)?([^:]+):(.+)/u.exec(remote);
    return match
      ? [
          match[1].toLowerCase(),
          match[2].replace(/\.git$/u, "").replace(/^\/+|\/+$/gu, ""),
        ]
      : null;
  }
  try {
    const parsed = new URL(remote);
    return [
      parsed.hostname.toLowerCase(),
      parsed.pathname.replace(/\.git$/u, "").replace(/^\/+|\/+$/gu, ""),
    ];
  } catch {
    return null;
  }
}

export function repositoryDocumentPath(
  link,
  repository,
  decode = decodeDocumentPath,
) {
  if (!repository || !/^https?:\/\//iu.test(link)) return null;
  let parsed;
  try {
    parsed = new URL(link);
  } catch {
    return null;
  }
  const [host, project] = repository;
  const remotePath = decode(parsed.pathname).replace(/^\/+/, "");
  let tail = null;
  if (parsed.hostname === host) {
    for (const route of ["blob", "raw"]) {
      const prefix = `${project}/${route}/`;
      if (remotePath.startsWith(prefix)) {
        tail = remotePath.slice(prefix.length);
        break;
      }
    }
  } else if (
    host === "github.com" &&
    parsed.hostname === "raw.githubusercontent.com"
  ) {
    const prefix = `${project}/`;
    if (remotePath.startsWith(prefix)) tail = remotePath.slice(prefix.length);
  }
  if (tail === null || !tail.includes("/")) return null;
  const components = tail.split("/");
  const boundary = components.findIndex(
    (part, index) => index > 0 && part === "docs",
  );
  return `/${components.slice(boundary < 0 ? 1 : boundary).join("/")}`;
}
