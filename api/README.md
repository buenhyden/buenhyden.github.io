---
title: "선택형 반응 API (blog-api)"
version: "1.1.1"
type: "common/service-readme"
status: "active"
owner: "backend-implementer"
updated: "2026-12-16"
---

# 선택형 반응 API (blog-api)

## Service

### Purpose

정적 블로그에 조회수, 좋아요, 문의 폼을 붙이는 Cloudflare Worker입니다.
Workers·D1·Rate Limiting·Turnstile 무료 한도 안에서 동작하도록 만들었습니다.

사이트는 이 API 없이도 그대로 동작합니다. `config/_default/params.toml`의
`[engagement] apiBase`가 비어 있거나 API가 응답하지 않으면 세 기능은 화면에 나오지 않습니다.

### Interfaces

| Method | Path                     | 설명                                                                                                                       |
| :----- | :----------------------- | :------------------------------------------------------------------------------------------------------------------------- |
| `GET`  | `/api/views?slug=<path>` | 조회수 읽기                                                                                                                |
| `POST` | `/api/views?slug=<path>` | 조회수 증가. 같은 방문자는 하루 한 번만 셉니다                                                                             |
| `GET`  | `/api/likes?slug=<path>` | 좋아요 수 읽기                                                                                                             |
| `POST` | `/api/likes?slug=<path>` | 좋아요 증가. 같은 방문자는 하루 한 번만 셉니다                                                                             |
| `POST` | `/api/contact`           | 문의 저장. JSON `{ name?, email?, message, page?, token, variant?, topic?, organization?, consent? }`, Turnstile 검증 필수 |

`slug`는 사이트 경로(`/posts/...`)이며 끝의 `/`는 떼고, 한글 경로는 퍼센트 인코딩 형태로 저장합니다.

사업 사이트의 문의는 `variant: "inquiry"`로 보냅니다. 이때 `topic`(`reconciliation`, `evidence`, `integration`, `other` 중 하나), `email`, `consent: true`가 필요하고, `organization`은 선택이며 한 줄 120자까지입니다. `variant`를 빼면 지금까지의 일반 문의와 같습니다. 사업 문의는 `migrations/0002_inquiry.sql`을 적용하기 전에는 503으로 거절되고, 일반 문의는 그대로 저장됩니다.

| 직계 항목                          | 찾을 내용                |
| :--------------------------------- | :----------------------- |
| [src/](./src/)                     | Worker 구현              |
| [migrations/](./migrations/)       | D1 스키마 이전           |
| [test/](./test/)                   | `node:test` 회귀         |
| [wrangler.jsonc](./wrangler.jsonc) | Worker·바인딩·cron 설정  |
| [package.json](./package.json)     | 로컬 실행·배포·이전 명령 |

## Usage

### Prerequisites

Node.js 26 이상이 필요하며 명령은 `api/` 폴더에서 실행합니다. 배포·원격 이전·비밀값 교체는 운영자가
직접 실행하며, 절차는 [RUN-0023(blog-api 운영)](../docs/05.operations/03.runbooks/0023-blog-api-operations.md)에 있습니다.
비밀값은 문서·테스트·로그에 쓰지 않습니다.

### Selected Start

무료 한도 보호:

- 브라우저 쓰기는 `ALLOWED_ORIGINS`에 있는 사이트에서 온 요청만 받습니다. Origin 헤더는 스크립트가 꾸밀 수 있으므로, 실제 보호는 아래 sitemap·하루 한 번·Rate Limiting입니다.
- 조회수·좋아요는 `SITEMAP_URL`의 sitemap에 있는 경로만 올릴 수 있습니다. 목록에 없으면 404, sitemap을 못 읽으면 503입니다. sitemap은 1시간 캐시합니다.
- 같은 방문자(날짜·`VISITOR_SALT`·IP 또는 IPv6 /64의 해시)는 경로마다 하루 한 번만 셉니다. 좋아요도 하루 단위라, 같은 방문자가 다음 날 다시 누르면 1 늘어납니다. 같은 통신사 NAT 뒤의 방문자는 하루 한 칸을 나눠 씁니다. D1에는 IP를 저장하지 않습니다.
- `WRITE_LIMITER`는 IP별 분당 20회, `CONTACT_LIMITER`는 IP별 분당 3회입니다. 바인딩이 없으면 쓰기를 막습니다(fail closed). IPv6는 /48 단위로 셉니다.
- 문의 본문은 32 KB까지 받고(한글 5,000자와 가장 긴 토큰이 들어가는 크기), Turnstile 토큰은 블로그 호스트에서 발급된 것만 인정합니다. Turnstile이 10초 안에 답하지 않으면 저장하지 않고 503으로 답합니다.
- 매일 cron이 이틀 지난 방문 표시와 1년 지난 문의를 지웁니다.
- Rate Limiting은 위치별·근사치로 동작하므로, 하루 전체 쓰기 상한은 아닙니다. 많은 IP를 가진 공격자는 D1 하루 쓰기 한도를 채울 수 있습니다. 사용량은 대시보드에서 확인합니다.
- `workers.dev` 주소에는 WAF 규칙을 걸 수 없어 GET 요청 수는 제한되지 않습니다. 요청 한도(하루 10만, 계정 공유)를 지키려면 사용자 도메인 경로로 옮기고 `/api/*`에 무료 WAF Rate Limiting 규칙을 거는 것을 권합니다.

## Checks

### Readiness

```bash
printf 'VISITOR_SALT=local\n' > .dev.vars   # 로컬 비밀값, git에 올라가지 않습니다
npm run migrate:local
npm run dev
npm test   # Node 26, 의존성 없이 node:test로 실행
```

### Failure Handling

이 폴더의 소유자는 `backend-implementer`입니다(frontmatter 기준). `npm test`의 종료 코드와 실패 출력을 확인합니다.
Worker와 D1은 이 저장소 밖 Cloudflare 계정에 있으므로, 원격 배포·이전이 실패하면 운영자가 RUN-0023의 되돌리기
절차를 따릅니다. 수정이 이 폴더의 범위를 벗어나야 하거나 필요한 승인이 없으면 작업을 멈추고 운영자에게 확인합니다.
