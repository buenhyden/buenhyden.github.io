import { readFile, realpath, stat } from "node:fs/promises";
import { realpathSync, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const selectedExportDir = process.env.TEST_EXPORT_DIR;
if (selectedExportDir !== undefined && !selectedExportDir.trim()) {
  throw new Error("TEST_EXPORT_DIR must name an existing directory");
}
const rootDir =
  selectedExportDir === undefined
    ? path.resolve(__dirname, "../../out")
    : realpathSync(path.resolve(selectedExportDir));
if (selectedExportDir !== undefined && !statSync(rootDir).isDirectory()) {
  throw new Error("TEST_EXPORT_DIR must name an existing directory");
}
const host = process.env.SMOKE_HOST || "127.0.0.1";
const port = Number(process.env.PORT || 3000);

const contentTypeByExt = {
  ".avif": "image/avif",
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".xml": "application/xml; charset=utf-8",
};

function toSafePath(urlPath) {
  const cleanPath = decodeURIComponent(urlPath.split("?")[0]);
  const withIndex = cleanPath.endsWith("/")
    ? `${cleanPath}index.html`
    : cleanPath;
  const relativePath = withIndex.replace(/^\/+/, "");
  const resolvedPath = path.resolve(rootDir, relativePath);
  const containment = path.relative(rootDir, resolvedPath);

  if (
    containment === ".." ||
    containment.startsWith(`..${path.sep}`) ||
    path.isAbsolute(containment)
  ) {
    return null;
  }

  return resolvedPath;
}

function getContentType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return contentTypeByExt[ext] || "application/octet-stream";
}

async function resolveExistingInsideRoot(filePath) {
  const [root, target] = await Promise.all([
    realpath(rootDir),
    realpath(filePath),
  ]);
  const relative = path.relative(root, target);
  if (
    relative === ".." ||
    relative.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relative)
  ) {
    return null;
  }
  return target;
}

function isDocumentRequest(urlPath) {
  const pathname = urlPath.split("?")[0];
  const extension = path.extname(pathname).toLowerCase();
  return extension === "" || extension === ".html";
}

async function serveNotFound(req, res) {
  if (req.url && isDocumentRequest(req.url)) {
    try {
      const fallbackPath = path.join(rootDir, "404.html");
      const resolvedFallback = await resolveExistingInsideRoot(fallbackPath);
      if (!resolvedFallback) throw new Error("Invalid 404 path");
      const body = await readFile(resolvedFallback);
      res.writeHead(404, {
        "Cache-Control": "no-store",
        "Content-Type": getContentType(fallbackPath),
      });
      res.end(body);
      return;
    } catch {
      // Fall through to a plain response when no exported 404 exists.
    }
  }

  res.writeHead(404, {
    "Cache-Control": "no-store",
    "Content-Type": "text/plain; charset=utf-8",
  });
  res.end("Not Found");
}

const server = createServer(async (req, res) => {
  if (!req.url) {
    res.writeHead(400);
    res.end("Bad Request");
    return;
  }

  let filePath;
  try {
    filePath = toSafePath(req.url);
  } catch (error) {
    if (!(error instanceof URIError)) throw error;
    res.writeHead(400);
    res.end("Bad Request");
    return;
  }
  if (!filePath) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  try {
    const resolvedPath = await resolveExistingInsideRoot(filePath);
    if (!resolvedPath) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }
    const fileStat = await stat(resolvedPath);
    if (!fileStat.isFile()) {
      await serveNotFound(req, res);
      return;
    }

    const body = await readFile(resolvedPath);
    res.writeHead(200, {
      "Cache-Control": "no-store",
      "Content-Type": getContentType(filePath),
    });
    res.end(body);
  } catch {
    await serveNotFound(req, res);
  }
});

server.listen(port, host, () => {
  // Playwright webServer waits for URL readiness; this log is for local diagnosis.
  const address = server.address();
  const boundPort =
    typeof address === "object" && address ? address.port : port;
  console.log(`Static smoke server running at http://${host}:${boundPort}`);
});
