import type { Env, ExecutionContextLike } from "./bindings.ts";

// Public API for the static blog: page views, likes and the contact form.
// The site must keep working when this Worker is down, so every client call
// treats a failure as "show nothing" rather than an error page.
//
// Free-tier protection, in order: writes only from the blog's own origins,
// only for paths the published sitemap lists, at most once per visitor per
// path per day, and under a per-IP rate limit. The contact form also needs a
// Turnstile token issued for the blog's own hosts and has a tighter limit.
// A business inquiry is a contact message with a required topic,
// email and privacy consent, and an optional organisation.

// Checked first: trimming slashes from an unbounded path costs quadratic time.
const MAX_RAW_SLUG = 1024;
const SLUG_RE = /^\/[A-Za-z0-9/._~%-]{0,299}$/;
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}$/;
// Room for 5000 Korean characters (3 bytes each) and the longest token.
const MAX_BODY_BYTES = 32 * 1024;
// Below the site's 15 s wait, so a late check is refused and nothing is stored
// after the visitor was told that sending failed.
const TURNSTILE_TIMEOUT_MS = 10_000;
const SITEMAP_TTL_MS = 60 * 60 * 1000;
const SITEMAP_RETRY_MS = 60 * 1000;
const DISCORD_LIMIT = 2000;
const RESEND_URL = "https://api.resend.com/emails";
// Without a verified domain, Resend sends only from this address and only to
// the account owner's own mailbox.
const RESEND_DEFAULT_FROM = "Blog contact <onboarding@resend.dev>";
const SUBJECT_PAGE_LIMIT = 80;
const ORGANIZATION_LIMIT = 120;
const LINE_BREAK_RE = /[\r\n\u2028\u2029]/;

/** Inquiry topics and the Korean labels the alerts use. */
export const TOPIC_LABELS = {
  reconciliation: "데이터 대조·정산",
  evidence: "증빙·감사 기록",
  integration: "시스템 연동",
  other: "기타",
} as const;
export type Topic = keyof typeof TOPIC_LABELS;

function isTopic(value: unknown): value is Topic {
  return typeof value === "string" && Object.hasOwn(TOPIC_LABELS, value);
}
const VISIT_RETENTION_DAYS = 2;
const CONTACT_RETENTION_DAYS = 365;
const TURNSTILE_VERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";

type Json = Record<string, unknown>;
type Counter = "views" | "likes";

function allowedOrigins(env: Env): Set<string> {
  return new Set(
    env.ALLOWED_ORIGINS.split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
  );
}

function corsHeaders(request: Request, env: Env): Headers {
  const headers = new Headers({ Vary: "Origin" });
  const origin = request.headers.get("Origin");
  if (origin && allowedOrigins(env).has(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    headers.set("Access-Control-Allow-Headers", "Content-Type");
    headers.set("Access-Control-Max-Age", "86400");
  }
  return headers;
}

function json(
  request: Request,
  env: Env,
  body: Json,
  status = 200,
  extra: Record<string, string> = {},
): Response {
  const headers = corsHeaders(request, env);
  headers.set("Content-Type", "application/json; charset=utf-8");
  headers.set("Cache-Control", "no-store");
  for (const [key, value] of Object.entries(extra)) headers.set(key, value);
  return new Response(JSON.stringify(body), { status, headers });
}

/**
 * Canonical page path: percent-encoded as a browser sends it, one leading
 * slash, no trailing slash except root. `%61` and `a` map to the same slug.
 */
export function normalizeSlug(raw: string | null): string | null {
  if (!raw || raw.length > MAX_RAW_SLUG) return null;
  let canonical: string;
  try {
    canonical = encodeURI(decodeURI(raw));
  } catch {
    return null;
  }
  const trimmed =
    canonical.length > 1 ? canonical.replace(/\/+$/, "") : canonical;
  const slug = trimmed || "/";
  return SLUG_RE.test(slug) && !slug.includes("//") ? slug : null;
}

let sitemapCache: { slugs: Set<string>; loadedAt: number } | null = null;
let sitemapFailedAt = 0;

/** Test hook: forget the cached sitemap. */
export function resetSitemapCache(): void {
  sitemapCache = null;
  sitemapFailedAt = 0;
}

function sitemapSlug(loc: string): string | null {
  try {
    const decoded = loc.trim().replaceAll("&amp;", "&");
    return normalizeSlug(new URL(decoded).pathname);
  } catch {
    return null;
  }
}

/** Paths the published site lists; null when the sitemap can't be read. */
async function publishedSlugs(env: Env): Promise<Set<string> | null> {
  const now = Date.now();
  if (sitemapCache && now - sitemapCache.loadedAt < SITEMAP_TTL_MS) {
    return sitemapCache.slugs;
  }
  // After a failed load, wait a minute before fetching again.
  if (now - sitemapFailedAt < SITEMAP_RETRY_MS)
    return sitemapCache?.slugs ?? null;
  try {
    const response = await fetch(env.SITEMAP_URL);
    if (response.ok) {
      const xml = await response.text();
      const slugs = new Set<string>();
      for (const match of xml.matchAll(/<loc>([^<]{1,2048})<\/loc>/g)) {
        const slug = sitemapSlug(match[1]);
        if (slug) slugs.add(slug);
      }
      if (slugs.size > 0) {
        sitemapCache = { slugs, loadedAt: now };
        return slugs;
      }
    }
    console.warn("sitemap unavailable", response.status);
  } catch (error) {
    console.warn("sitemap fetch failed", (error as Error)?.name);
  }
  sitemapFailedAt = now;
  return sitemapCache?.slugs ?? null;
}

function clientIp(request: Request): string {
  return request.headers.get("CF-Connecting-IP") ?? "unknown";
}

/**
 * IPv6 clients are keyed by a prefix: /64 (one host's usual share) for the
 * visitor id, /48 (one site's usual allocation) for rate limits, since a single
 * tunnel user can hold a whole /48.
 */
export function ipKey(ip: string, bits: 48 | 64 = 64): string {
  if (!ip.includes(":")) return ip;
  const [head] = ip.split("::");
  const groups = ip.includes("::")
    ? [...head.split(":").filter(Boolean), "0", "0", "0", "0"]
    : ip.split(":");
  return `${groups.slice(0, bits / 16).join(":")}::/${bits}`;
}

async function isLimited(
  limiter: Env["WRITE_LIMITER"],
  route: string,
  request: Request,
): Promise<boolean> {
  // A missing binding fails closed: writes stop rather than go unlimited.
  if (!limiter) return true;
  const { success } = await limiter.limit({
    key: `${route}:${ipKey(clientIp(request), 48)}`,
  });
  return !success;
}

function isAllowedWrite(request: Request, env: Env): boolean {
  const origin = request.headers.get("Origin");
  return origin !== null && allowedOrigins(env).has(origin);
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Salted, day-scoped hash of the client network; the IP is never stored. */
async function visitorId(
  env: Env,
  request: Request,
  day: string,
): Promise<string> {
  const data = new TextEncoder().encode(
    `${day}|${env.VISITOR_SALT}|${ipKey(clientIp(request))}`,
  );
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
  return [...digest.slice(0, 16)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function readCounter(
  env: Env,
  counter: Counter,
  slug: string,
): Promise<number> {
  const row =
    counter === "views"
      ? await env.DB.prepare("SELECT views AS n FROM page_views WHERE slug = ?")
          .bind(slug)
          .first<{ n: number }>()
      : await env.DB.prepare(
          "SELECT count AS n FROM reactions WHERE slug = ? AND kind = 'like'",
        )
          .bind(slug)
          .first<{ n: number }>();
  return row?.n ?? 0;
}

async function incrementCounter(
  env: Env,
  counter: Counter,
  slug: string,
): Promise<number> {
  const row =
    counter === "views"
      ? await env.DB.prepare(
          `INSERT INTO page_views (slug, views) VALUES (?, 1)
           ON CONFLICT(slug) DO UPDATE SET views = views + 1, updated_at = datetime('now')
           RETURNING views AS n`,
        )
          .bind(slug)
          .first<{ n: number }>()
      : await env.DB.prepare(
          `INSERT INTO reactions (slug, kind, count) VALUES (?, 'like', 1)
           ON CONFLICT(slug, kind) DO UPDATE SET count = count + 1, updated_at = datetime('now')
           RETURNING count AS n`,
        )
          .bind(slug)
          .first<{ n: number }>();
  return row?.n ?? 0;
}

/** Records the visitor once per day; true when this is their first time. */
async function firstVisitToday(
  env: Env,
  request: Request,
  counter: Counter,
  slug: string,
): Promise<boolean> {
  const day = today();
  const result = await env.DB.prepare(
    "INSERT OR IGNORE INTO visits (day, kind, slug, visitor) VALUES (?, ?, ?, ?)",
  )
    .bind(day, counter, slug, await visitorId(env, request, day))
    .run();
  return (result.meta?.changes ?? 0) > 0;
}

async function handleCounter(
  request: Request,
  env: Env,
  url: URL,
  counter: Counter,
): Promise<Response> {
  const slug = normalizeSlug(url.searchParams.get("slug"));
  if (!slug) return json(request, env, { error: "invalid_slug" }, 400);

  if (request.method === "GET") {
    return json(request, env, {
      [counter]: await readCounter(env, counter, slug),
    });
  }

  if (!isAllowedWrite(request, env)) {
    return json(request, env, { error: "forbidden_origin" }, 403);
  }
  if (!env.VISITOR_SALT) {
    return json(request, env, { error: "unavailable" }, 503);
  }
  if (await isLimited(env.WRITE_LIMITER, counter, request)) {
    console.warn("counter rate limited");
    return json(request, env, { error: "rate_limited" }, 429, {
      "Retry-After": "60",
    });
  }
  const published = await publishedSlugs(env);
  if (!published) return json(request, env, { error: "unavailable" }, 503);
  if (!published.has(slug)) {
    console.warn("counter unknown page");
    return json(request, env, { error: "unknown_page" }, 404);
  }

  const value = (await firstVisitToday(env, request, counter, slug))
    ? await incrementCounter(env, counter, slug)
    : await readCounter(env, counter, slug);
  return json(request, env, { [counter]: value });
}

function optionalText(value: unknown, max: number): string | null | undefined {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") return undefined;
  const text = singleLine(value);
  if (text.length === 0) return null;
  return text.length <= max ? text : undefined;
}

export type ContactVariant = "general" | "inquiry";

export interface ContactInput {
  variant?: ContactVariant;
  topic?: Topic | null;
  organization?: string | null;
  name: string | null;
  email: string | null;
  message: string;
  page: string | null;
  token: string;
}

/** Validates the contact payload; returns an error code or the clean input. */
export function parseContact(body: unknown): ContactInput | string {
  if (typeof body !== "object" || body === null) return "invalid_body";
  const data = body as Record<string, unknown>;

  const variant =
    data.variant === undefined || data.variant === "general"
      ? "general"
      : data.variant === "inquiry"
        ? "inquiry"
        : undefined;
  if (!variant) return "invalid_variant";

  const message =
    typeof data.message === "string"
      ? multiLine(data.message).trim()
      : undefined;
  if (!message || message.length < 5 || message.length > 5000) {
    return "invalid_message";
  }
  const name = optionalText(data.name, 100);
  if (name === undefined) return "invalid_name";
  const email = optionalText(data.email, 254);
  if (email === undefined || (email !== null && !EMAIL_RE.test(email))) {
    return "invalid_email";
  }
  const topic =
    data.topic === undefined || data.topic === null || data.topic === ""
      ? null
      : data.topic;
  if (topic !== null && !isTopic(topic)) return "invalid_topic";
  if (
    typeof data.organization === "string" &&
    LINE_BREAK_RE.test(data.organization)
  ) {
    return "invalid_organization";
  }
  const organization = optionalText(data.organization, ORGANIZATION_LIMIT);
  if (organization === undefined) return "invalid_organization";
  if (variant === "inquiry") {
    if (topic === null) return "invalid_topic";
    if (email === null) return "invalid_email";
    if (data.consent !== true) return "missing_consent";
  }
  const page =
    data.page === undefined ? null : normalizeSlug(String(data.page));
  const token = typeof data.token === "string" ? data.token : "";
  if (!token || token.length > 2048) return "missing_token";

  return {
    variant,
    topic,
    organization,
    name,
    email,
    message,
    page,
    token,
  };
}

/** The topic's Korean label, or null for a message without a topic. */
export function topicLabel(topic: Topic | null | undefined): string | null {
  return topic ? TOPIC_LABELS[topic] : null;
}

async function verifyTurnstile(
  env: Env,
  token: string,
  ip: string,
): Promise<boolean> {
  if (!env.TURNSTILE_SECRET) return false;
  const form = new FormData();
  form.append("secret", env.TURNSTILE_SECRET);
  form.append("response", token);
  if (ip !== "unknown") form.append("remoteip", ip);

  const response = await fetch(TURNSTILE_VERIFY_URL, {
    method: "POST",
    body: form,
    signal: AbortSignal.timeout(TURNSTILE_TIMEOUT_MS),
  });
  if (!response.ok) return false;
  const result = (await response.json()) as {
    success?: boolean;
    hostname?: string;
  };
  if (result.success !== true) return false;

  // The token must come from one of the blog's own hosts.
  const hosts = new Set(
    [...allowedOrigins(env)].map((origin) => new URL(origin).hostname),
  );
  return typeof result.hostname === "string" && hosts.has(result.hostname);
}

// Control, format (bidi), unpaired surrogate and line separator characters.
const CONTROL_RE = /[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/gu;
// Newlines stay in a message, and so do the joiners that emoji and some
// scripts need.
const MESSAGE_KEEP = "\n\u200c\u200d";

/** One line of visitor text: no control, format or bidi characters. */
export function singleLine(text: string): string {
  return text.replace(CONTROL_RE, " ").trim();
}

/** Visitor text with its newlines and joiners but no other control characters. */
function multiLine(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(CONTROL_RE, (char) => (MESSAGE_KEEP.includes(char) ? char : " "));
}

/** Visitor text for a code block: keeps newlines, cannot close the block. */
export function blockText(text: string): string {
  return multiLine(text).replace(/`{3,}/g, (fence) =>
    fence.split("").join("ˋ"),
  );
}

/** A header value as inline code, so links and markdown stay inert. */
function inlineCode(value: string): string {
  return `\`${singleLine(value).replaceAll("`", "ˋ") || "-"}\``;
}

export function notificationBody(input: ContactInput): Json {
  const lines = ["새 블로그 문의"];
  const label = topicLabel(input.topic);
  if (label) lines.push(`주제: ${inlineCode(label)}`);
  if (input.organization) {
    lines.push(`소속: ${inlineCode(input.organization)}`);
  }
  lines.push(
    `이름: ${inlineCode(input.name ?? "-")}`,
    `이메일: ${inlineCode(input.email ?? "-")}`,
    `페이지: ${inlineCode(input.page ?? "-")}`,
  );
  const header = lines.join("\n");
  const open = `${header}\n\`\`\`text\n`;
  const close = "\n```";
  // Discord rejects content over 2000 characters, so the message is cut to fit.
  const room = Math.max(0, DISCORD_LIMIT - open.length - close.length);
  // The cut may split an emoji; Discord rejects the unpaired half.
  const body = blockText(input.message)
    .slice(0, room)
    .replace(/\p{Cs}$/u, "");
  return {
    content: `${open}${body}${close}`,
    // No pings and no link previews from visitor text.
    allowed_mentions: { parse: [] },
    flags: 4,
  };
}

/**
 * The Resend request for a contact alert. Plain text only, so visitor text is
 * never rendered as HTML; Reply-To is the visitor's address when they gave one.
 */
export function emailBody(input: ContactInput, env: Env): Json {
  const page = singleLine(input.page ?? "-").slice(0, SUBJECT_PAGE_LIMIT);
  const label = topicLabel(input.topic);
  const topicLines = label ? [`주제: ${label}`] : [];
  if (input.organization) {
    topicLines.push(`소속: ${singleLine(input.organization) || "-"}`);
  }
  const text = [
    "새 블로그 문의",
    ...topicLines,
    `이름: ${singleLine(input.name ?? "-") || "-"}`,
    `이메일: ${singleLine(input.email ?? "-") || "-"}`,
    `페이지: ${singleLine(input.page ?? "-") || "-"}`,
    "",
    multiLine(input.message),
  ].join("\n");
  const body: Json = {
    from: singleLine(env.NOTIFY_EMAIL_FROM ?? "") || RESEND_DEFAULT_FROM,
    to: [singleLine(env.NOTIFY_EMAIL ?? "")],
    subject: `[블로그 문의${label ? `·${label}` : ""}] ${page || "-"}`,
    text,
  };
  const replyTo = singleLine(input.email ?? "");
  if (replyTo && EMAIL_RE.test(replyTo)) body.reply_to = [replyTo];
  return body;
}

async function notifyDiscord(env: Env, input: ContactInput): Promise<void> {
  if (!env.NOTIFY_WEBHOOK_URL) return;
  const response = await fetch(env.NOTIFY_WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(notificationBody(input)),
  });
  if (!response.ok) console.warn("contact notify status", response.status);
}

function sendMail(env: Env, body: Json): Promise<Response> {
  return fetch(RESEND_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

async function notifyEmail(env: Env, input: ContactInput): Promise<void> {
  if (!env.RESEND_API_KEY || !env.NOTIFY_EMAIL) return;
  const { reply_to: replyTo, ...body } = emailBody(input, env);
  let response = await sendMail(
    env,
    replyTo ? { ...body, reply_to: replyTo } : body,
  );
  // Resend may refuse an address this Worker let through. The text already
  // names it, so the alert goes out without Reply-To instead of being lost.
  if (replyTo && (response.status === 400 || response.status === 422)) {
    response = await sendMail(env, body);
  }
  if (!response.ok) console.warn("contact email status", response.status);
}

/** Sends every configured alert; one failing never stops the other. */
async function notify(env: Env, input: ContactInput): Promise<void> {
  const results = await Promise.allSettled([
    notifyDiscord(env, input),
    notifyEmail(env, input),
  ]);
  for (const result of results) {
    if (result.status === "rejected") {
      console.error("contact notify failed", (result.reason as Error)?.name);
    }
  }
}

/** Reads at most `limit` bytes; null when the body is larger. */
async function readLimited(
  request: Request,
  limit: number,
): Promise<string | null> {
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

/**
 * Stores a contact message. Only a message with a topic or an organisation
 * names the columns migration 0002 adds, so general contact keeps working on a
 * database without it; such an inquiry fails and the caller answers 503.
 */
async function storeContact(env: Env, input: ContactInput): Promise<void> {
  if (input.topic || input.organization) {
    await env.DB.prepare(
      `INSERT INTO contact_messages (name, email, body, page, topic, organization)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        input.name,
        input.email,
        input.message,
        input.page,
        input.topic ?? null,
        input.organization ?? null,
      )
      .run();
    return;
  }
  await env.DB.prepare(
    "INSERT INTO contact_messages (name, email, body, page) VALUES (?, ?, ?, ?)",
  )
    .bind(input.name, input.email, input.message, input.page)
    .run();
}

async function handleContact(
  request: Request,
  env: Env,
  ctx: ExecutionContextLike,
): Promise<Response> {
  if (request.method !== "POST") {
    return json(request, env, { error: "method_not_allowed" }, 405);
  }
  if (!isAllowedWrite(request, env)) {
    return json(request, env, { error: "forbidden_origin" }, 403);
  }
  if (await isLimited(env.CONTACT_LIMITER, "contact", request)) {
    console.warn("contact rate limited");
    return json(request, env, { error: "rate_limited" }, 429, {
      "Retry-After": "60",
    });
  }

  const declared = Number(request.headers.get("Content-Length") ?? "0");
  if (declared > MAX_BODY_BYTES) {
    return json(request, env, { error: "too_large" }, 413);
  }
  const raw = await readLimited(request, MAX_BODY_BYTES);
  if (raw === null) return json(request, env, { error: "too_large" }, 413);

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json(request, env, { error: "invalid_body" }, 400);
  }
  const input = parseContact(body);
  if (typeof input === "string") {
    return json(request, env, { error: input }, 400);
  }

  if (!(await verifyTurnstile(env, input.token, clientIp(request)))) {
    console.warn("contact captcha failed");
    return json(request, env, { error: "captcha_failed" }, 403);
  }

  await storeContact(env, input);

  ctx.waitUntil(
    notify(env, input).catch((error: unknown) => {
      console.error("contact notify failed", (error as Error)?.name);
    }),
  );
  return json(request, env, { ok: true }, 201);
}

export async function handleRequest(
  request: Request,
  env: Env,
  ctx: ExecutionContextLike,
): Promise<Response> {
  const url = new URL(request.url);

  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: corsHeaders(request, env),
    });
  }

  try {
    if (url.pathname === "/api/views" || url.pathname === "/api/likes") {
      if (request.method !== "GET" && request.method !== "POST") {
        return json(request, env, { error: "method_not_allowed" }, 405);
      }
      return await handleCounter(
        request,
        env,
        url,
        url.pathname === "/api/views" ? "views" : "likes",
      );
    }
    if (url.pathname === "/api/contact") {
      return await handleContact(request, env, ctx);
    }
    return json(request, env, { error: "not_found" }, 404);
  } catch (error) {
    console.error("request failed", url.pathname, (error as Error)?.name);
    return json(request, env, { error: "unavailable" }, 503);
  }
}

/** Daily cleanup: visit markers expire quickly, messages after a year. */
export async function cleanup(env: Env): Promise<void> {
  const remove = async (query: string, days: number) => {
    await env.DB.prepare(query).bind(`-${days} days`).run();
  };
  // Messages first, and neither failure stops the other.
  const results = await Promise.allSettled([
    remove(
      "DELETE FROM contact_messages WHERE created_at < datetime('now', ?)",
      CONTACT_RETENTION_DAYS,
    ),
    remove(
      "DELETE FROM visits WHERE day <= date('now', ?)",
      VISIT_RETENTION_DAYS,
    ),
  ]);
  for (const result of results) {
    if (result.status === "rejected") throw result.reason;
  }
}

export default {
  fetch: handleRequest,
  scheduled(_controller: unknown, env: Env, ctx: ExecutionContextLike): void {
    ctx.waitUntil(cleanup(env));
  },
};
