---
title: "Optional Engagement API on Cloudflare Workers and D1"
version: "1.1.0"
type: "sdlc/product-architecture-decision"
status: "proposed"
owner: "architect"
updated: "2026-12-16"
artifact_id: "PROD-ADR-0102"
adoption: "운영자 2026-12-15: 'SPEC-0178 Spec, Plan, PROD-ADR-0102 승인하고 검토 가이드 준비해'"
layer: "architecture"
scope:
  subject: "site"
  layer: "product"
---

# Optional Engagement API on Cloudflare Workers and D1

## 문서 개요

### 목적과 독자

This record states where the static blog's page views, likes and contact form run, and why. The operator and the site maintainers use it to approve the runtime choice that SPEC-0178 (Stage 03) implements and to see what that choice changes at the product's public boundary.

### 책임과 적용 범위

It owns one choice: an optional Cloudflare Worker named `blog-api`, with a D1 database, Rate Limiting bindings and Turnstile, serves the three features for the static site. It also fixes the invariants that make the choice safe to add to a site that must work without a runtime server. The exact routes, limits and acceptance belong to SPEC-0178. Account provisioning, secrets, deployment and filling the site configuration are operator actions outside this record.

## 내용 계약

### 입력과 전제

Inputs are the operator's request of 2026-12-14 for page views, likes and a contact form, the operator's selection "Cloudflare로 진행" over the Supabase option on the same day, and the request "이에 대한 PR에서 ARCHITECTURE, spec을 작성하여 이를 진행할 수 있도록 한다." that asked for this record and the Spec. The code inputs were the engagement API (now `api/`) and the site's engagement components (now `src/components/features/engagement/`) at `a26f951` on branch `claude/blog-engagement-api` (base dev `fe51a9f`) of the private source repository. The governing product constraints are [REQ-0006](../../01.requirements/0006-full-blog-redesign-ia.md) REQ-0006-IF-0001 (static export stays the delivery model), the statement in `PRODUCT.md` that the product contract must remain achievable without a runtime application server, and the static build in `DESIGN.md` section 13.

### 본문과 규칙

#### 개발 맥락과 제약

The site is a Next.js static export served by GitHub Pages from the public repository `buenhyden/buenhyden.github.io`. It has no server, so it cannot count views, record likes or accept a message. Comments already run outside the site through Giscus. The operator wants the three features at no recurring cost.

Constraints that any option must meet:

- The site keeps working, and stays fully readable, when the service is absent, misconfigured, slow or down. REQ-0006-IF-0001 and the `PRODUCT.md` statement above stay true.
- Every write comes from anonymous visitors over the public internet, so the service is a public trust boundary: untrusted input, secrets, stored personal data (contact name, email and message) and an abuse surface that can exhaust a free quota.
- GitHub Pages cannot set response headers, so the site has no Content Security Policy to lean on.
- No paid plan, and no service that stops serving after a period without traffic.

#### 검토한 기술 대안

| Option                                                             | Benefit                                                                                                                  | Cost and Risk                                                                                                                                         | Reason                                                                                   |
| :----------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------- |
| A. Cloudflare Worker with D1, Rate Limiting and Turnstile (chosen) | Free tier covers the expected traffic; per-IP rate limiting and a CAPTCHA check run in the same platform; no idle pause. | A second deploy target and account; Rate Limiting is per location and approximate; D1 write quota can still be spent by abuse that passes the limits. | Selected by the operator ("Cloudflare로 진행").                                          |
| B. Supabase (Postgres with row-level security)                     | Managed database and REST; familiar SQL.                                                                                 | The free project pauses after 7 days without activity; abuse limits and CAPTCHA verification would have to be built separately.                       | Not selected: the pause breaks a low-traffic blog and the abuse controls are extra work. |
| C. Firebase (Firestore and Cloud Functions)                        | Managed client SDKs.                                                                                                     | Cloud Functions need the paid Blaze plan; server-side Turnstile verification needs a function.                                                        | Not selected: needs a paid plan.                                                         |
| D. Cloudflare Pages Functions                                      | Same platform as A, deployed with a Pages project.                                                                       | The site is served by GitHub Pages, not Cloudflare Pages, so a Pages project would exist only to host functions.                                      | Not selected: a standalone Worker is the smaller change.                                 |
| E. A service on the hy-home cluster exposed through a Tunnel       | No third-party account; full control.                                                                                    | The home cluster becomes a public dependency with its own uptime, patching and abuse exposure.                                                        | Not selected: puts a personal infrastructure on the public boundary.                     |
| F. No runtime service                                              | Nothing to operate.                                                                                                      | No view counts, likes or contact form.                                                                                                                | Not selected: the operator asked for the features.                                       |

#### 선택과 근거

Option A, under these invariants:

1. **Optional by configuration.** The site reads an `[engagement]` block in `config/_default/params.toml` with `apiBase` and `turnstileSiteKey`, both empty by default. Empty `apiBase` ships none of the three features; an `apiBase` that is not an `https` URL without query or hash fails configuration loading.
2. **Failure-tolerant client.** Every client call has a short timeout, sends no credentials and resolves to nothing on any failure; the page then renders without the engagement elements. The static export, its routes and its build do not depend on the Worker.
3. **Public boundary controls on every write.** Writes are accepted only from the blog's own origins; counters only for paths the published sitemap lists; each visitor counts once per path per day, keyed by a salted, day-scoped hash so the IP is never stored; per-IP rate limits fail closed when their binding is missing; contact messages need a Turnstile token verified on the server for one of the blog's hosts and have a size cap.
4. **Bounded retention.** Daily cleanup removes visit markers after 2 days and contact messages after 365 days.
5. **Minimal disclosure.** Errors return a generic JSON body; logs carry the route and error name only; an optional webhook notification strips control characters and disables mentions.

The choice keeps cost at the free tier, puts abuse controls in the same platform as the data, and leaves the static site unchanged when the Worker is absent. The operator accepted these residual risks with this record: Rate Limiting is per location and approximate, so there is no global daily write cap; the site still has no CSP; and the counter allowlist depends on the published sitemap being readable; an attacker with many networks (an IPv6 /48 is cheap) can still fill the account's daily D1 write quota; the `workers.dev` route takes no WAF rule, so the account's daily request quota has no limit until the Worker moves to a custom-domain route with a WAF rate-limiting rule; and a leaked, never-rotated `VISITOR_SALT` would let the two days of visit marks be mapped back to IPv4 addresses.

##### Authority and Effect

Proposed on 2026-12-14 from the operator's request and selection above, and accepted on the operator's instruction of 2026-12-15. Creating Cloudflare resources, secrets, deployment and filling `[engagement]` each need the operator's separate approval; accepting this record does not grant them.

#### 운영 영향 및 이관 대상

- The product gains an optional runtime component outside the static export and a second deploy target (`api/`, deployed with Wrangler) beside the Pages build.
- The operator holds a Cloudflare account, a D1 database, a Turnstile widget and two required secrets (`TURNSTILE_SECRET`, `VISITOR_SALT`) and optional alert secrets (`NOTIFY_WEBHOOK_URL` for Discord; `RESEND_API_KEY` and `NOTIFY_EMAIL` for email). Rotating `VISITOR_SALT` only resets the same-day dedupe.
- D1 holds contact messages, which are personal data; reading them is an operator query, and they leave after 365 days.
- The optional email alert goes through Resend's free plan (100 a day, 3,000 a month) because Cloudflare's own email sending needs a domain on Cloudflare DNS, which the blog lacks. With it on, contact data also passes through Resend's account; a later custom domain can switch the alert to Cloudflare's `send_email` binding without changing the stored data.
- At closeout the durable meaning moves as the SPEC-0178 Plan (Stage 03) maps it: the optional-feature outcome to the product requirement owner, and the structure, trust boundary and the deploy, secret, retention and rollback procedure to an operations runbook. `PRODUCT.md` and `DESIGN.md` section 13 are updated as consumers so that "no runtime server" reads as "no required runtime server".

## 적용과 확인

### 적용 방법

The code lands first with `[engagement]` empty, so merging changes nothing a reader sees. The operator then provisions the Cloudflare resources and deploys the Worker, checks it live, and finally fills `[engagement]` and rebuilds the site. Each step is reversible by emptying `[engagement]` and rebuilding.

### 확인 기준

SPEC-0178's Task records the Worker and site tests and, after approval, the live observations. The operator decides acceptance; passing tests do not replace that decision.

## 관계와 출처

### 관련 문서

- designs: SPEC-0178 (Stage 03) — behaviour, interfaces and acceptance of the engagement API.
- requires: [REQ-0006](../../01.requirements/0006-full-blog-redesign-ia.md) — REQ-0006-IF-0001 keeps static export as the delivery model.
- defines: [PROD-AD-0006](../01.descriptions/0006-editorial-notebook-product.md) — the product structure that now names the optional component.
- operates: [Deploy runbook](../../05.operations/03.runbooks/0003-deploy.md) — the Pages delivery this record leaves unchanged.

### 외부 근거

Platform limits and behaviour are from Cloudflare's documentation for Workers, D1, the Workers Rate Limiting binding and Turnstile server-side validation (https://developers.cloudflare.com/workers/, https://developers.cloudflare.com/d1/, https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/, https://developers.cloudflare.com/turnstile/get-started/server-side-validation/). The Supabase idle pause and the Firebase Blaze requirement are as given in the option comparison the operator chose from on 2026-12-14; they were not re-checked for this record.
