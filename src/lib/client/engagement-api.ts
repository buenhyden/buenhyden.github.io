// Browser client for api. Every call resolves to null on any failure
// (no config, network error, timeout, non-2xx), so callers render nothing
// instead of an error and the static site keeps working on its own.

const TIMEOUT_MS = 2500;
// The API may wait up to 10 s for the Turnstile check before it stores a
// message; giving up earlier would report a stored message as not sent.
const CONTACT_TIMEOUT_MS = 15_000;

export type ContactVariant = "general" | "inquiry";

/** Inquiry topics the API accepts, in the order the form lists them. */
export const INQUIRY_TOPICS = [
  "reconciliation",
  "evidence",
  "integration",
  "other",
] as const;
export type InquiryTopic = (typeof INQUIRY_TOPICS)[number];

export type ContactPayload = {
  variant?: ContactVariant;
  topic?: InquiryTopic;
  organization?: string;
  name?: string;
  email?: string;
  message: string;
  page?: string;
  consent?: boolean;
  token: string;
};

export type ContactResult = "sent" | "rejected" | "unavailable";

/** The page identity the API counts: pathname without a trailing slash. */
export function engagementSlug(pathname: string): string {
  const trimmed = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return trimmed || "/";
}

async function request(
  url: string,
  init: RequestInit = {},
  timeoutMs = TIMEOUT_MS,
): Promise<Response | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
      credentials: "omit",
      mode: "cors",
    });
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function readCount(
  response: Response | null,
  field: "views" | "likes",
): Promise<number | null> {
  if (!response?.ok) return null;
  try {
    const body = (await response.json()) as Record<string, unknown>;
    const value = body[field];
    return typeof value === "number" && Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

function counterUrl(apiBase: string, field: "views" | "likes", slug: string) {
  return `${apiBase}/api/${field}?slug=${encodeURIComponent(slug)}`;
}

export async function getCount(
  apiBase: string,
  field: "views" | "likes",
  slug: string,
): Promise<number | null> {
  return readCount(await request(counterUrl(apiBase, field, slug)), field);
}

export async function addCount(
  apiBase: string,
  field: "views" | "likes",
  slug: string,
): Promise<number | null> {
  return readCount(
    await request(counterUrl(apiBase, field, slug), { method: "POST" }),
    field,
  );
}

export async function sendContact(
  apiBase: string,
  payload: ContactPayload,
): Promise<ContactResult> {
  const response = await request(
    `${apiBase}/api/contact`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    CONTACT_TIMEOUT_MS,
  );
  if (!response) return "unavailable";
  if (response.ok) return "sent";
  return response.status >= 500 || response.status === 429
    ? "unavailable"
    : "rejected";
}
