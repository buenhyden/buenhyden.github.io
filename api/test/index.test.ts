import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import type { D1Database, Env, RateLimit } from "../src/bindings.ts";
import {
  blockText,
  cleanup,
  emailBody,
  handleRequest,
  ipKey,
  normalizeSlug,
  notificationBody,
  parseContact,
  resetSitemapCache,
  topicLabel,
} from "../src/index.ts";

const ORIGIN = "https://buenhyden.github.io";
const SITEMAP_URL = "https://buenhyden.github.io/sitemap.xml";
const KOREAN_SLUG = "/posts/%EB%B0%B1%EC%97%94%EB%93%9C";

const SITEMAP = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://buenhyden.github.io/</loc></url>
  <url><loc>https://buenhyden.github.io/posts/a/</loc></url>
  <url><loc>https://buenhyden.github.io/posts/백엔드/</loc></url>
</urlset>`;

// In-memory stand-in for the statements the Worker runs.
function fakeDb() {
  const views = new Map<string, number>();
  const likes = new Map<string, number>();
  const visits = new Set<string>();
  const contacts: unknown[][] = [];
  const deletes: string[] = [];
  const db: D1Database = {
    prepare(query: string) {
      let args: unknown[] = [];
      const statement = {
        bind(...values: unknown[]) {
          args = values;
          return statement;
        },
        async first<T>() {
          const slug = String(args[0]);
          const table = query.includes("page_views") ? views : likes;
          if (query.startsWith("SELECT")) {
            return (table.has(slug) ? { n: table.get(slug) } : null) as T;
          }
          table.set(slug, (table.get(slug) ?? 0) + 1);
          return { n: table.get(slug) } as T;
        },
        async run() {
          if (query.includes("INTO visits")) {
            const key = args.join("|");
            if (visits.has(key)) return { meta: { changes: 0 } };
            visits.add(key);
            return { meta: { changes: 1 } };
          }
          if (query.startsWith("DELETE")) {
            deletes.push(query);
            return { meta: { changes: 0 } };
          }
          contacts.push(args);
          return { meta: { changes: 1 } };
        },
      };
      return statement;
    },
  };
  return { db, views, likes, visits, contacts, deletes };
}

const allow: RateLimit = { limit: async () => ({ success: true }) };
const deny: RateLimit = { limit: async () => ({ success: false }) };

function env(overrides: Partial<Env> = {}): Env {
  return {
    DB: fakeDb().db,
    WRITE_LIMITER: allow,
    CONTACT_LIMITER: allow,
    ALLOWED_ORIGINS: `${ORIGIN},https://buenhyden.pages.dev`,
    SITEMAP_URL,
    VISITOR_SALT: "salt",
    TURNSTILE_SECRET: "secret",
    ...overrides,
  };
}

const ctx = { waitUntil: (_promise: Promise<unknown>) => undefined };

function request(
  path: string,
  init: RequestInit = {},
  origin: string | null = ORIGIN,
  ip = "203.0.113.7",
) {
  const headers = new Headers(init.headers);
  if (origin) headers.set("Origin", origin);
  headers.set("CF-Connecting-IP", ip);
  return new Request(`https://blog-api.example.workers.dev${path}`, {
    ...init,
    headers,
  });
}

let fetchMock: ReturnType<typeof mock.method> | undefined;
let turnstileResult: Record<string, unknown> = { success: false };
let sitemapStatus = 200;
let sitemapCalls = 0;

beforeEach(() => {
  resetSitemapCache();
  turnstileResult = { success: false };
  sitemapStatus = 200;
  sitemapCalls = 0;
  fetchMock = mock.method(
    globalThis,
    "fetch",
    async (input: string | URL | Request) => {
      const url = String(input instanceof Request ? input.url : input);
      if (url === SITEMAP_URL) {
        sitemapCalls += 1;
        return new Response(SITEMAP, { status: sitemapStatus });
      }
      return new Response(JSON.stringify(turnstileResult), { status: 200 });
    },
  );
});
afterEach(() => {
  fetchMock?.mock.restore();
});

describe("normalizeSlug", () => {
  it("strips trailing slashes and keeps the root", () => {
    assert.equal(normalizeSlug("/posts/a/"), "/posts/a");
    assert.equal(normalizeSlug("/"), "/");
  });
  it("gives one slug for raw and percent-encoded Korean paths", () => {
    assert.equal(normalizeSlug("/posts/백엔드/"), KOREAN_SLUG);
    assert.equal(normalizeSlug(`${KOREAN_SLUG}/`), KOREAN_SLUG);
  });
  it("rejects paths that are not site paths", () => {
    assert.equal(normalizeSlug(null), null);
    assert.equal(normalizeSlug("posts/a"), null);
    assert.equal(normalizeSlug("//evil.example"), null);
    assert.equal(normalizeSlug("/a?b=1"), null);
    assert.equal(normalizeSlug("/%E0%A4%A"), null);
    assert.equal(normalizeSlug(`/${"a".repeat(400)}`), null);
  });
  it("refuses an overlong path before the costly slash trim", () => {
    const replace = mock.method(String.prototype, "replace");
    try {
      assert.equal(normalizeSlug(`${"/".repeat(16_000)}x`), null);
      assert.equal(replace.mock.callCount(), 0);
    } finally {
      replace.mock.restore();
    }
  });
});

describe("ipKey", () => {
  it("keeps IPv4 and keys IPv6 by its /64", () => {
    assert.equal(ipKey("203.0.113.7"), "203.0.113.7");
    assert.equal(ipKey("2001:db8:1:2:3:4:5:6"), "2001:db8:1:2::/64");
    assert.equal(ipKey("2001:db8::1"), "2001:db8:0:0::/64");
    assert.equal(ipKey("2001:db8:1:2:3:4:5:6", 48), "2001:db8:1::/48");
  });
});

describe("counters", () => {
  it("counts a visitor once per day and reads the count on GET", async () => {
    const e = env();
    const post = () =>
      handleRequest(
        request("/api/views?slug=/posts/a/", { method: "POST" }),
        e,
        ctx,
      );
    const first = await post();
    assert.equal(first.status, 200);
    assert.deepEqual(await first.json(), { views: 1 });
    assert.equal(first.headers.get("Access-Control-Allow-Origin"), ORIGIN);

    const again = await post();
    assert.deepEqual(await again.json(), { views: 1 });

    const other = await handleRequest(
      request(
        "/api/views?slug=/posts/a",
        { method: "POST" },
        ORIGIN,
        "198.51.100.9",
      ),
      e,
      ctx,
    );
    assert.deepEqual(await other.json(), { views: 2 });

    const read = await handleRequest(
      request("/api/views?slug=/posts/a"),
      e,
      ctx,
    );
    assert.deepEqual(await read.json(), { views: 2 });
    assert.equal(sitemapCalls, 1);
  });

  it("counts a Korean post by its encoded path", async () => {
    const response = await handleRequest(
      request(`/api/likes?slug=${encodeURIComponent(`${KOREAN_SLUG}/`)}`, {
        method: "POST",
      }),
      env(),
      ctx,
    );
    assert.deepEqual(await response.json(), { likes: 1 });
  });

  it("refuses pages that the sitemap does not list", async () => {
    const store = fakeDb();
    const response = await handleRequest(
      request("/api/views?slug=/posts/made-up", { method: "POST" }),
      env({ DB: store.db }),
      ctx,
    );
    assert.equal(response.status, 404);
    assert.equal(store.views.size, 0);
  });

  it("answers 503 for writes when the sitemap cannot be read", async () => {
    sitemapStatus = 500;
    const response = await handleRequest(
      request("/api/views?slug=/posts/a", { method: "POST" }),
      env(),
      ctx,
    );
    assert.equal(response.status, 503);
  });

  it("waits a minute before refetching a failed sitemap", async () => {
    sitemapStatus = 500;
    const e = env();
    const post = () =>
      handleRequest(
        request("/api/views?slug=/posts/a", { method: "POST" }),
        e,
        ctx,
      );
    assert.equal((await post()).status, 503);
    sitemapStatus = 200;
    assert.equal((await post()).status, 503);
    assert.equal(sitemapCalls, 1);
  });

  it("answers 503 for writes without a visitor salt", async () => {
    const response = await handleRequest(
      request("/api/views?slug=/posts/a", { method: "POST" }),
      env({ VISITOR_SALT: undefined }),
      ctx,
    );
    assert.equal(response.status, 503);
  });

  it("refuses writes from other origins", async () => {
    const response = await handleRequest(
      request(
        "/api/likes?slug=/posts/a",
        { method: "POST" },
        "https://evil.example",
      ),
      env(),
      ctx,
    );
    assert.equal(response.status, 403);
    assert.equal(response.headers.get("Access-Control-Allow-Origin"), null);
  });

  it("returns 429 when the limiter says no or is missing", async () => {
    for (const WRITE_LIMITER of [deny, undefined]) {
      const response = await handleRequest(
        request("/api/likes?slug=/posts/a", { method: "POST" }),
        env({ WRITE_LIMITER }),
        ctx,
      );
      assert.equal(response.status, 429);
    }
  });

  it("rejects a bad slug", async () => {
    const response = await handleRequest(
      request("/api/views?slug=nope"),
      env(),
      ctx,
    );
    assert.equal(response.status, 400);
  });

  it("answers 503 when the database fails", async () => {
    const broken: D1Database = {
      prepare() {
        throw new Error("down");
      },
    };
    const response = await handleRequest(
      request("/api/views?slug=/posts/a"),
      env({ DB: broken }),
      ctx,
    );
    assert.equal(response.status, 503);
  });
});

describe("parseContact", () => {
  it("accepts a minimal message", () => {
    const parsed = parseContact({ message: "hello there", token: "t" });
    assert.equal(typeof parsed, "object");
  });
  it("rejects short messages, bad emails and missing tokens", () => {
    assert.equal(
      parseContact({ message: "hi", token: "t" }),
      "invalid_message",
    );
    assert.equal(
      parseContact({ message: "hello there", email: "nope", token: "t" }),
      "invalid_email",
    );
    assert.equal(parseContact({ message: "hello there" }), "missing_token");
  });
});

describe("parseContact cleaning", () => {
  it("keeps terminal control sequences out of the stored text", () => {
    const parsed = parseContact({
      name: "Kim\u001b[2J",
      organization: "Acme\u202e",
      message: "line one\r\nline two\u001b]52;c;QQ==\u0007 \ud800",
      token: "t",
    });
    assert.notEqual(typeof parsed, "string");
    if (typeof parsed === "string") return;
    assert.equal(parsed.name, "Kim [2J");
    assert.equal(parsed.organization, "Acme");
    assert.equal(parsed.message, "line one\nline two ]52;c;QQ==");
  });
  it("keeps a name on one line and joined emoji whole", () => {
    const parsed = parseContact({
      name: "Kim\u2028Email: x@example.com\u2029",
      message: "hello 👨\u200d👩\u200d👧",
      token: "t",
    });
    assert.notEqual(typeof parsed, "string");
    if (typeof parsed === "string") return;
    assert.equal(parsed.name, "Kim Email: x@example.com");
    assert.equal(parsed.message, "hello 👨\u200d👩\u200d👧");
  });
});

describe("parseContact inquiry", () => {
  const inquiry = {
    variant: "inquiry",
    topic: "evidence",
    organization: "Acme Foods",
    email: "kim@example.com",
    message: "We need audit records.",
    consent: true,
    token: "t",
  };

  it("accepts a complete inquiry", () => {
    const parsed = parseContact(inquiry);
    assert.equal(typeof parsed, "object");
    if (typeof parsed === "string") return;
    assert.equal(parsed.variant, "inquiry");
    assert.equal(parsed.topic, "evidence");
    assert.equal(parsed.organization, "Acme Foods");
  });

  it("requires a known topic, an email and consent", () => {
    assert.equal(
      parseContact({ ...inquiry, topic: undefined }),
      "invalid_topic",
    );
    assert.equal(parseContact({ ...inquiry, topic: "sales" }), "invalid_topic");
    assert.equal(
      parseContact({ ...inquiry, topic: "__proto__" }),
      "invalid_topic",
    );
    assert.equal(
      parseContact({ ...inquiry, email: undefined }),
      "invalid_email",
    );
    assert.equal(parseContact({ ...inquiry, email: "nope" }), "invalid_email");
    assert.equal(
      parseContact({ ...inquiry, consent: undefined }),
      "missing_consent",
    );
    assert.equal(
      parseContact({ ...inquiry, consent: "true" }),
      "missing_consent",
    );
  });

  it("keeps the organisation to one short line", () => {
    assert.equal(
      parseContact({ ...inquiry, organization: "Acme\nBcc: x" }),
      "invalid_organization",
    );
    assert.equal(
      parseContact({ ...inquiry, organization: "a".repeat(121) }),
      "invalid_organization",
    );
    assert.equal(
      parseContact({ ...inquiry, organization: 42 }),
      "invalid_organization",
    );
    const without = parseContact({ ...inquiry, organization: "" });
    assert.equal(typeof without === "object" && without.organization, null);
  });

  it("rejects an unknown variant", () => {
    assert.equal(
      parseContact({ ...inquiry, variant: "sales" }),
      "invalid_variant",
    );
  });

  it("keeps general messages free of the new fields", () => {
    const parsed = parseContact({ message: "hello there", token: "t" });
    assert.equal(typeof parsed, "object");
    if (typeof parsed === "string") return;
    assert.equal(parsed.variant, "general");
    assert.equal(parsed.topic, null);
    assert.equal(parsed.organization, null);
    assert.equal(
      parseContact({ message: "hello there", topic: "x", token: "t" }),
      "invalid_topic",
    );
  });

  it("labels every topic in Korean", () => {
    assert.equal(topicLabel("reconciliation"), "데이터 대조·정산");
    assert.equal(topicLabel("evidence"), "증빙·감사 기록");
    assert.equal(topicLabel("integration"), "시스템 연동");
    assert.equal(topicLabel("other"), "기타");
    assert.equal(topicLabel(null), null);
  });
});

describe("notificationBody", () => {
  it("keeps visitor text inside the code block and blocks pings", () => {
    const body = notificationBody({
      name: "@everyone‮ **boss**",
      email: null,
      message: "hi\n```\n@here [link](https://evil.example)\n```",
      page: "/posts/a",
      token: "t",
    });
    const content = String(body.content);
    assert.deepEqual(body.allowed_mentions, { parse: [] });
    assert.equal(body.flags, 4);
    assert.equal(content.includes("‮"), false);
    assert.match(content, /이름: `@everyone {2}\*\*boss\*\*`/u);
    // Only the opening and closing fences remain.
    assert.equal(content.match(/```/g)?.length, 2);
    assert.equal(content.endsWith("\n```"), true);
  });
  it("keeps links inert and fits Discord's 2000 characters", () => {
    const body = notificationBody({
      name: "https://evil.example/login",
      email: "x".repeat(60) + "@" + "y".repeat(180),
      message: "z".repeat(5000),
      page: "/posts/a",
      token: "t",
    });
    const content = String(body.content);
    assert.equal(content.length <= 2000, true);
    assert.match(content, /이름: `https:\/\/evil\.example\/login`/u);
    assert.equal(content.endsWith("\n```"), true);
  });
  it("never cuts an emoji in half at the limit", () => {
    for (const pad of ["", "z"]) {
      const body = notificationBody({
        name: null,
        email: null,
        message: pad + "😀".repeat(2000),
        page: null,
        token: "t",
      });
      assert.doesNotMatch(String(body.content), /\p{Cs}/u);
    }
  });
  it("adds the topic and organisation as inline code", () => {
    const body = notificationBody({
      variant: "inquiry",
      topic: "integration",
      organization: "[Acme](https://evil.example)",
      name: null,
      email: "kim@example.com",
      message: "hello there",
      page: "/",
      token: "t",
    });
    const content = String(body.content);
    assert.match(content, /\n주제: `시스템 연동`\n/u);
    assert.match(content, /\n소속: `\[Acme\]\(https:\/\/evil\.example\)`\n/u);
  });
  it("keeps newlines in the message", () => {
    assert.equal(blockText("a\r\nb\u0007c"), "a\nb c");
  });
});

describe("emailBody", () => {
  const input = {
    name: "Kim\r\nBcc: x@evil.example",
    email: "kim@example.com",
    message: "line 1\r\nline 2\u0007<b>raw</b>",
    page: "/posts/a",
    token: "t",
  };

  it("sends plain text to the configured mailbox from Resend's test sender", () => {
    const body = emailBody(input, env({ NOTIFY_EMAIL: "me@example.com" }));
    assert.equal(body.from, "Blog contact <onboarding@resend.dev>");
    assert.deepEqual(body.to, ["me@example.com"]);
    assert.equal(body.subject, "[블로그 문의] /posts/a");
    assert.equal("html" in body, false);
    const text = String(body.text);
    assert.match(text, /이름: Kim {2}Bcc: x@evil\.example\n/u);
    assert.match(text, /line 1\nline 2 <b>raw<\/b>$/u);
  });

  it("replies to the visitor only when the address is valid", () => {
    const withEmail = emailBody(input, env({ NOTIFY_EMAIL: "me@example.com" }));
    assert.deepEqual(withEmail.reply_to, ["kim@example.com"]);
    const without = emailBody(
      { ...input, email: null },
      env({ NOTIFY_EMAIL: "me@example.com" }),
    );
    assert.equal("reply_to" in without, false);
  });

  it("names the topic and organisation in the subject and body", () => {
    const body = emailBody(
      {
        ...input,
        variant: "inquiry",
        topic: "reconciliation",
        organization: "Acme Foods",
        page: "/",
      },
      env({ NOTIFY_EMAIL: "me@example.com" }),
    );
    assert.equal(body.subject, "[블로그 문의·데이터 대조·정산] /");
    const text = String(body.text);
    assert.match(
      text,
      /^새 블로그 문의\n주제: 데이터 대조·정산\n소속: Acme Foods\n이름: /u,
    );
    assert.deepEqual(body.reply_to, ["kim@example.com"]);
  });

  it("uses a configured sender and keeps the subject to one short line", () => {
    const body = emailBody(
      { ...input, page: `/posts/${"a".repeat(200)}` },
      env({
        NOTIFY_EMAIL: "me@example.com",
        NOTIFY_EMAIL_FROM: "Blog <blog@example.com>",
      }),
    );
    assert.equal(body.from, "Blog <blog@example.com>");
    assert.equal(
      String(body.subject).length <= "[블로그 문의] ".length + 80,
      true,
    );
  });
});

describe("contact", () => {
  const body = JSON.stringify({
    name: "Kim",
    email: "kim@example.com",
    message: "Nice post, thanks!",
    page: "/about/",
    token: "token",
  });

  it("stores a verified message", async () => {
    turnstileResult = { success: true, hostname: "buenhyden.github.io" };
    const store = fakeDb();
    const response = await handleRequest(
      request("/api/contact", { method: "POST", body }),
      env({ DB: store.db }),
      ctx,
    );
    assert.equal(response.status, 201);
    assert.deepEqual(store.contacts[0], [
      "Kim",
      "kim@example.com",
      "Nice post, thanks!",
      "/about",
    ]);
  });

  const inquiry = JSON.stringify({
    variant: "inquiry",
    topic: "evidence",
    organization: "Acme Foods",
    email: "kim@example.com",
    message: "We need audit records.",
    page: "/",
    consent: true,
    token: "token",
  });

  it("stores an inquiry with its topic and organisation", async () => {
    turnstileResult = { success: true, hostname: "buenhyden.pages.dev" };
    const store = fakeDb();
    const response = await handleRequest(
      request(
        "/api/contact",
        { method: "POST", body: inquiry },
        "https://buenhyden.pages.dev",
      ),
      env({ DB: store.db }),
      ctx,
    );
    assert.equal(response.status, 201);
    assert.deepEqual(store.contacts[0], [
      null,
      "kim@example.com",
      "We need audit records.",
      "/",
      "evidence",
      "Acme Foods",
    ]);
  });

  it("refuses an inquiry without consent before the challenge", async () => {
    turnstileResult = { success: true, hostname: "buenhyden.pages.dev" };
    const store = fakeDb();
    const response = await handleRequest(
      request(
        "/api/contact",
        {
          method: "POST",
          body: JSON.stringify({ ...JSON.parse(inquiry), consent: false }),
        },
        "https://buenhyden.pages.dev",
      ),
      env({ DB: store.db }),
      ctx,
    );
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { error: "missing_consent" });
    assert.equal(store.contacts.length, 0);
  });

  it("answers 503 for an inquiry before migration 0002", async () => {
    turnstileResult = { success: true, hostname: "buenhyden.pages.dev" };
    const store = fakeDb();
    const db: D1Database = {
      prepare(query: string) {
        if (query.includes("topic")) {
          throw new Error(
            "D1_ERROR: table contact_messages has no column named topic",
          );
        }
        return store.db.prepare(query);
      },
    };
    const inquiryResponse = await handleRequest(
      request(
        "/api/contact",
        { method: "POST", body: inquiry },
        "https://buenhyden.pages.dev",
      ),
      env({ DB: db }),
      ctx,
    );
    assert.equal(inquiryResponse.status, 503);
    const general = await handleRequest(
      request("/api/contact", { method: "POST", body }),
      env({ DB: db }),
      ctx,
    );
    assert.equal(general.status, 201);
    assert.equal(store.contacts.length, 1);
  });

  it("mails the alert even when the Discord webhook fails", async () => {
    turnstileResult = { success: true, hostname: "buenhyden.github.io" };
    const pending: Promise<unknown>[] = [];
    const sent: { url: string; init?: RequestInit }[] = [];
    fetchMock?.mock.restore();
    fetchMock = mock.method(
      globalThis,
      "fetch",
      async (input: string | URL | Request, init?: RequestInit) => {
        const url = String(input instanceof Request ? input.url : input);
        if (url === "https://discord.example/hook") throw new TypeError("down");
        if (url === "https://api.resend.com/emails") {
          sent.push({ url, init });
          return new Response(JSON.stringify({ id: "1" }), { status: 200 });
        }
        return new Response(JSON.stringify(turnstileResult), { status: 200 });
      },
    );
    const store = fakeDb();
    const response = await handleRequest(
      request("/api/contact", { method: "POST", body }),
      env({
        DB: store.db,
        NOTIFY_WEBHOOK_URL: "https://discord.example/hook",
        RESEND_API_KEY: "re_test",
        NOTIFY_EMAIL: "me@example.com",
      }),
      { waitUntil: (promise) => pending.push(promise) },
    );
    assert.equal(response.status, 201);
    await Promise.all(pending);
    assert.equal(sent.length, 1);
    const headers = new Headers(sent[0].init?.headers);
    assert.equal(headers.get("Authorization"), "Bearer re_test");
    const payload = JSON.parse(String(sent[0].init?.body));
    assert.deepEqual(payload.to, ["me@example.com"]);
    assert.deepEqual(payload.reply_to, ["kim@example.com"]);
  });

  it("mails again without Reply-To when Resend refuses the request", async () => {
    const pending: Promise<unknown>[] = [];
    const mails: Record<string, unknown>[] = [];
    fetchMock?.mock.restore();
    fetchMock = mock.method(
      globalThis,
      "fetch",
      async (input: string | URL | Request, init?: RequestInit) => {
        if (String(input) !== "https://api.resend.com/emails") {
          return new Response(
            JSON.stringify({ success: true, hostname: "buenhyden.github.io" }),
          );
        }
        const mail = JSON.parse(String(init?.body));
        mails.push(mail);
        return new Response("{}", { status: mail.reply_to ? 422 : 200 });
      },
    );
    const response = await handleRequest(
      request("/api/contact", { method: "POST", body }),
      env({ RESEND_API_KEY: "re_test", NOTIFY_EMAIL: "me@example.com" }),
      { waitUntil: (promise) => pending.push(promise) },
    );
    assert.equal(response.status, 201);
    await Promise.all(pending);
    assert.equal(mails.length, 2);
    assert.equal("reply_to" in mails[1], false);
    assert.match(String(mails[1].text), /kim@example\.com/);
  });

  it("sends no mail without both Resend secrets", async () => {
    turnstileResult = { success: true, hostname: "buenhyden.github.io" };
    const pending: Promise<unknown>[] = [];
    const response = await handleRequest(
      request("/api/contact", { method: "POST", body }),
      env({ RESEND_API_KEY: "re_test" }),
      { waitUntil: (promise) => pending.push(promise) },
    );
    assert.equal(response.status, 201);
    await Promise.all(pending);
    const urls = fetchMock?.mock.calls.map((call) => String(call.arguments[0]));
    assert.equal(urls?.includes("https://api.resend.com/emails"), false);
  });

  it("uses its own limiter, which fails closed", async () => {
    turnstileResult = { success: true, hostname: "buenhyden.github.io" };
    for (const CONTACT_LIMITER of [deny, undefined]) {
      const store = fakeDb();
      const response = await handleRequest(
        request("/api/contact", { method: "POST", body }),
        env({ DB: store.db, CONTACT_LIMITER }),
        ctx,
      );
      assert.equal(response.status, 429);
      assert.equal(store.contacts.length, 0);
    }
  });

  it("rejects a token issued for another host", async () => {
    turnstileResult = { success: true, hostname: "evil.example" };
    const store = fakeDb();
    const response = await handleRequest(
      request("/api/contact", { method: "POST", body }),
      env({ DB: store.db }),
      ctx,
    );
    assert.equal(response.status, 403);
    assert.equal(store.contacts.length, 0);
  });

  it("rejects a failed challenge", async () => {
    turnstileResult = { success: false };
    const response = await handleRequest(
      request("/api/contact", { method: "POST", body }),
      env(),
      ctx,
    );
    assert.equal(response.status, 403);
  });

  it("stores the longest Korean message with the longest token", async () => {
    turnstileResult = { success: true, hostname: "buenhyden.github.io" };
    const store = fakeDb();
    const longest = JSON.stringify({
      name: "가".repeat(100),
      email: `${"a".repeat(64)}@${"b".repeat(186)}.kr`,
      message: "가".repeat(5000),
      page: "/about/",
      token: "t".repeat(2048),
    });
    const response = await handleRequest(
      request("/api/contact", { method: "POST", body: longest }),
      env({ DB: store.db }),
      ctx,
    );
    assert.equal(response.status, 201);
    assert.equal(store.contacts.length, 1);
  });

  it("stores nothing when the challenge check does not answer in time", async () => {
    const signal = AbortSignal.abort(new DOMException("late", "TimeoutError"));
    const timeout = mock.method(AbortSignal, "timeout", () => signal);
    fetchMock?.mock.restore();
    fetchMock = mock.method(
      globalThis,
      "fetch",
      async (_input: string | URL | Request, init?: RequestInit) => {
        init?.signal?.throwIfAborted();
        return new Response(
          JSON.stringify({ success: true, hostname: "buenhyden.github.io" }),
        );
      },
    );
    const store = fakeDb();
    try {
      const response = await handleRequest(
        request("/api/contact", { method: "POST", body }),
        env({ DB: store.db }),
        ctx,
      );
      assert.equal(response.status, 503);
    } finally {
      timeout.mock.restore();
    }
    assert.equal(store.contacts.length, 0);
  });

  it("rejects an oversized body, declared or streamed", async () => {
    const big = JSON.stringify({ message: "x".repeat(40_000), token: "t" });
    const declared = await handleRequest(
      request("/api/contact", {
        method: "POST",
        body: big,
        headers: { "Content-Length": String(big.length) },
      }),
      env(),
      ctx,
    );
    assert.equal(declared.status, 413);

    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(big));
        controller.close();
      },
    });
    const streamed = await handleRequest(
      request("/api/contact", {
        method: "POST",
        body: stream,
        duplex: "half",
      } as RequestInit),
      env(),
      ctx,
    );
    assert.equal(streamed.status, 413);
  });
});

describe("cleanup", () => {
  it("expires visit markers and old messages", async () => {
    const store = fakeDb();
    await cleanup(env({ DB: store.db }));
    assert.equal(store.deletes.length, 2);
    assert.match(store.deletes[0], /FROM contact_messages/);
    assert.match(store.deletes[1], /FROM visits WHERE day <= /);
  });
  it("deletes old messages even when the visit cleanup fails", async () => {
    const store = fakeDb();
    const db: D1Database = {
      prepare(query: string) {
        if (query.includes("visits")) throw new Error("quota");
        return store.db.prepare(query);
      },
    };
    await assert.rejects(cleanup(env({ DB: db })), /quota/);
    assert.equal(store.deletes.length, 1);
    assert.match(store.deletes[0], /FROM contact_messages/);
  });
});
