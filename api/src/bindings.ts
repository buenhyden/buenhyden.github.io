// Minimal shapes of the Cloudflare bindings this Worker uses. Kept local so the
// Worker type-checks and its tests run on plain Node without extra packages.
export interface D1RunResult {
  meta?: { changes?: number };
}

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<D1RunResult>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

export interface RateLimit {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

export interface ExecutionContextLike {
  waitUntil(promise: Promise<unknown>): void;
}

export interface Env {
  DB: D1Database;
  WRITE_LIMITER?: RateLimit;
  CONTACT_LIMITER?: RateLimit;
  ALLOWED_ORIGINS: string;
  SITEMAP_URL: string;
  VISITOR_SALT?: string;
  TURNSTILE_SECRET?: string;
  NOTIFY_WEBHOOK_URL?: string;
  // Mail alert through Resend: both secrets are needed, the sender is optional.
  RESEND_API_KEY?: string;
  NOTIFY_EMAIL?: string;
  NOTIFY_EMAIL_FROM?: string;
}
