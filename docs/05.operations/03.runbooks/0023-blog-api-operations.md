---
title: "blog-api 운영 Runbook"
version: "1.1.0"
type: "operation/runbook"
status: "active"
owner: "devops-engineer"
updated: "2026-12-16"
artifact_id: "RUN-0023"
adoption: "운영자 2026-12-15: '별도 Runbook으로 만들고 주제 값은 그대로 둬'"
layer: "operations"
scope:
  subject: "site"
  layer: "workspace"
---

# blog-api 운영 Runbook

## 문서 개요

### 목적과 독자

블로그의 조회수·좋아요·문의 폼을 제공하는 Cloudflare Worker `blog-api`를 운영하는 절차입니다. Cloudflare 계정을 가진 운영자가 배포, 비밀값 교체, 문의 확인과 삭제 요청, 문제 해결, 되돌리기를 할 때 읽습니다.

### 책임과 적용 범위

`api`의 Worker와 D1 데이터베이스, Turnstile, 알림 메일을 다룹니다. 블로그 정적 사이트의 배포는 [배포 Runbook](0003-deploy.md)이, 사이트가 이 기능을 선택적으로 쓴다는 요구는 [REQ-0006](../../01.requirements/0006-full-blog-redesign-ia.md)의 REQ-0006-FR-0013이 맡습니다.

## 내용 계약

### 입력과 전제

- 운영 중인 자원(2026-12-15 첫 배포): Worker `blog-api`(`https://blog-api.buenhyden.workers.dev`), D1 `blog-api`, Turnstile 위젯 하나, 비밀값 `TURNSTILE_SECRET`, `VISITOR_SALT`, `RESEND_API_KEY`, `NOTIFY_EMAIL`. 사이트 설정 `config/_default/params.toml`의 `[engagement]`에 주소와 공개 사이트 키가 있습니다.
- Wrangler는 `api/package.json`의 `wrangler` 스크립트에 고정한 판(지금 4.173.1)만 씁니다. 명령은 모두 `api`에서 `npm run wrangler -- …`로 실행합니다. 아래 명령은 Git Bash 문법입니다. `npm run`으로 시작하는 줄은 PowerShell에서도 그대로 됩니다.
- 비용: Workers와 D1은 무료 요금제입니다. 한도를 넘으면 요금이 아니라 요청 실패로 끝납니다. 계정의 Workers 요금제가 `Free`인지 Billing 화면에서 확인합니다.

### 본문과 규칙

#### Trigger and Scope

##### Trigger

- 처음 배포하거나, `api`의 코드·마이그레이션·설정이 바뀌어 다시 배포할 때
- 비밀값이 드러났거나 바꿀 때
- 문의를 읽거나 삭제 요청을 받았을 때
- 조회수·좋아요·문의가 동작하지 않을 때

##### Targets

| 대상               | 위치                                                            |
| ------------------ | --------------------------------------------------------------- |
| Worker 코드와 설정 | `api/src`, `api/wrangler.jsonc`                                 |
| 데이터베이스 구조  | `api/migrations/*.sql`                                          |
| 사이트 연결        | `config/_default/params.toml`의 `[engagement]`                  |
| 개인정보 안내      | 문의 폼 문구(`ContactForm.tsx`), `business-content/privacy*.md` |

#### Preflight

##### Authority

- 계정 작업(로그인, 자원 생성, 마이그레이션, 비밀값, 배포, 삭제)은 운영자가 직접 하거나 운영자가 그 작업을 승인한 세션이 합니다.
- 비밀값은 입력 창에만 넣습니다. 화면에 출력하거나 대화·문서·로그에 남기지 않습니다. 드러났다면 바로 바꿉니다.
- 데이터베이스 삭제는 되돌릴 수 없으므로 운영자의 명시적 승인 없이 하지 않습니다.

##### Environment

- `npm run wrangler -- whoami`로 계정이 맞는지 봅니다. 로그인 창의 `localhost` 연결이 실패하면 `npm run wrangler -- login --device`를 씁니다.
- 다시 배포할 때는 변경이 `main`에 병합되었는지 먼저 봅니다. Worker는 사이트와 따로 배포되므로 병합만으로는 바뀌지 않습니다.
- 자원이 없는 계정에서 처음 만들 때는 아래를 먼저 하고 1단계로 갑니다.
  1. `npm run wrangler -- d1 create blog-api`. 설정에 추가할지 물으면 `no`를 고르고, 출력된 `database_id`를 `wrangler.jsonc`에 넣어 커밋합니다. 비밀값이 아닙니다.
  2. 대시보드의 Turnstile에서 위젯을 만들고 호스트 이름에 `buenhyden.github.io`, `buenhyden.pages.dev`를 넣습니다. Site Key는 `[engagement]`에, Secret Key는 4단계의 `TURNSTILE_SECRET`에 씁니다.
  3. 4단계로 비밀값 네 개를 넣습니다. Worker가 아직 없다고 하면 새로 만들도록 허용합니다.
  4. 첫 배포 때 `workers.dev` 하위 도메인 이름을 정하면 주소가 `https://blog-api.<이름>.workers.dev`가 됩니다.
  5. 대시보드의 `blog-api` 설정에서 호출 로그(Invocation logs)가 꺼져 있는지 봅니다. 미리보기 주소는 `wrangler.jsonc`에서 꺼 두었습니다.

#### Procedure

##### Steps

| Step | Action                                  | Expected Result                                     | On Failure                             |
| ---- | --------------------------------------- | --------------------------------------------------- | -------------------------------------- |
| 1    | 마이그레이션을 적용합니다.              | `No migrations to apply` 또는 새 파일마다 성공 표시 | 배포하지 않고 오류를 확인합니다.       |
| 2    | Worker를 배포합니다.                    | 주소와 `schedule: 17 0 * * *`가 출력됩니다.         | 오류 행을 문제 해결 표에서 찾습니다.   |
| 3    | 실제 주소에서 확인합니다.               | 아래 확인 표의 응답이 나옵니다.                     | 되돌리기 절로 갑니다.                  |
| 4    | 비밀값을 바꿉니다(필요할 때).           | `secret list`에 이름이 있고 새 버전이 생깁니다.     | 같은 명령을 다시 실행합니다.           |
| 5    | 문의를 읽습니다(필요할 때).             | 최근 문의가 나옵니다.                               | 계정과 데이터베이스 이름을 확인합니다. |
| 6    | 삭제 요청을 처리합니다(요청이 왔을 때). | 해당 문의와 알림 메일이 지워집니다.                 | 요청한 사람에게 처리 지연을 알립니다.  |

1. 마이그레이션을 적용합니다. 새 파일이 없으면 아무것도 바꾸지 않습니다.

   ```bash
   npm run migrate:remote
   ```

2. Worker를 배포하고 배포 목록을 봅니다.

   ```bash
   npm run deploy
   npm run wrangler -- deployments list
   ```

3. 실제 주소에서 확인합니다. 문의는 잘못된 토큰으로 보내므로 저장되지 않습니다. 조회수 증가 요청은 실제 수에 1을 더하므로 필요할 때만 씁니다.

   | 요청                                                                | 기대 응답              |
   | ------------------------------------------------------------------- | ---------------------- |
   | `GET /api/views?slug=/about/`                                       | 200과 `{"views":…}`    |
   | `POST /api/views?slug=/about/`, `Origin` 없음                       | 403 `forbidden_origin` |
   | `POST /api/views?slug=/no-such-page/`, 블로그 `Origin`              | 404 `unknown_page`     |
   | `POST /api/contact`, 블로그 `Origin`, 내용 5자 이상, 토큰 `invalid` | 403 `captcha_failed`   |
   | `POST /api/contact`, 내용 4자 이하                                  | 400 `invalid_message`  |

   ```bash
   A=https://blog-api.buenhyden.workers.dev; O=https://buenhyden.github.io
   curl -s -w ' [%{http_code}]\n' "$A/api/views?slug=/about/"
   curl -s -w ' [%{http_code}]\n' -X POST -H "Origin: $O" -H "Content-Type: application/json" \
     -d '{"message":"live check only","token":"invalid"}' "$A/api/contact"
   ```

   실제 문의 한 건을 확인하려면 블로그의 소개 페이지에서 5자 이상으로 보냅니다. 폼의 이메일 링크는 Worker를 거치지 않습니다. 원인을 봐야 하면 보내는 동안 `npm run wrangler -- tail blog-api`를 켜 둡니다. 출력에는 방문자 IP가 담기므로 파일로 남겼다면 확인 뒤 지웁니다.

4. 비밀값을 바꿉니다. 바꾸면 Worker의 새 버전이 바로 적용되므로 다시 배포하지 않아도 됩니다.

   ```bash
   npm run wrangler -- secret put TURNSTILE_SECRET   # Turnstile 위젯의 Secret Key. Cloudflare API 키가 아닙니다.
   node -e "process.stdout.write(require('crypto').randomBytes(32).toString('hex'))" | clip
   npm run wrangler -- secret put VISITOR_SALT       # 위에서 복사한 값을 붙입니다. 화면에 출력하지 않습니다.
   npm run wrangler -- secret put RESEND_API_KEY
   npm run wrangler -- secret put NOTIFY_EMAIL       # Resend 가입 메일
   npm run wrangler -- secret list
   ```

   `VISITOR_SALT`를 바꾸면 그날 이미 센 방문자가 한 번 더 셀 수 있습니다. Discord 알림(`NOTIFY_WEBHOOK_URL`)은 개인정보 안내에 Discord를 넣기 전에는 켜지 않습니다.

5. 문의를 읽습니다.

   ```bash
   npm run wrangler -- d1 execute blog-api --remote \
     --command "SELECT id, topic, organization, name, email, page, created_at, body FROM contact_messages ORDER BY id DESC LIMIT 20"
   ```

   새 문의는 알림 메일로도 옵니다. 보낸 주소는 Resend 기본 주소(`onboarding@resend.dev`)이고, 방문자가 이메일을 남겼으면 답장이 방문자에게 갑니다.

6. 삭제 요청을 처리합니다. 개인정보 안내에서 약속한 순서이며, 요청한 사람이 보낸 사람이 맞는지 먼저 확인합니다.

   ```bash
   npm run wrangler -- d1 execute blog-api --remote \
     --command "DELETE FROM contact_messages WHERE id = <id>"
   ```

   메일함에서 그 문의의 알림 메일을 지우고 휴지통에서도 지웁니다. Resend의 발송 기록은 30일 뒤 자동으로 지워지며, 정보 주체의 삭제 요청이면 Resend 지원팀에 먼저 지워 달라고 요청할 수 있습니다(https://resend.com/security/gdpr).

##### Stop Conditions

- 마이그레이션이 하나라도 실패하면 배포하지 않습니다.
- 3단계의 응답이 표와 다르면 사이트 설정을 바꾸지 않고 되돌리기 절로 갑니다.
- 계정이 예상과 다르면(`whoami`) 어떤 명령도 실행하지 않습니다.

#### Verification

##### Expected Results

- 3단계의 응답이 표와 같고, 블로그 글에 조회수와 좋아요, 소개 페이지에 문의 폼이 보입니다.
- 매일 00:17 UTC(09:17 KST)의 정리 작업이 이틀 지난 방문 표시와 365일 지난 문의를 지웁니다.

| 증상                                                               | 원인                                                   | 조치                                                    |
| ------------------------------------------------------------------ | ------------------------------------------------------ | ------------------------------------------------------- |
| 마이그레이션·배포가 `database 00000000-…`를 찾지 못함              | `wrangler.jsonc`의 `database_id`가 실제 값이 아님      | `npm run wrangler -- d1 list`의 ID를 넣습니다           |
| 배포 중 `workers.dev` 하위 도메인을 등록하라고 함                  | 계정의 첫 Worker                                       | 이름을 정합니다. 새 주소는 인증서가 몇 분 뒤 열립니다   |
| 브라우저에 `localhost:8976` 연결 거부                              | 로그인 콜백에 닿지 못함                                | `npm run wrangler -- login --device`                    |
| 문의가 403 `captcha_failed`                                        | `TURNSTILE_SECRET`이 없거나 틀림, 위젯에 호스트 없음   | Secret Key를 다시 넣고 위젯 호스트를 확인합니다         |
| 문의가 400 `invalid_message`                                       | 내용이 5자 미만                                        | 정상 동작입니다                                         |
| 조회수·좋아요 쓰기가 503                                           | `VISITOR_SALT`가 없음                                  | 비밀값을 넣습니다                                       |
| 저장은 되는데 메일이 없음, `tail`에 `contact email status 401/403` | Resend 키가 틀렸거나 `NOTIFY_EMAIL`이 가입 메일이 아님 | 키를 다시 넣거나 가입 메일을 씁니다                     |
| 같은 곳에서 문의를 연달아 보내면 429                               | 분당 3회 제한                                          | 정상 동작입니다. 새 연결마다 조금 더 통과할 수 있습니다 |

##### Unverified Conditions

- 매일 정리 작업이 실제로 지운 기록은 아직 관찰하지 않았습니다.
- 하루 무료 한도(Workers 요청 10만, D1 쓰기 10만 행)에 닿았을 때의 동작은 문서로만 확인했습니다.
- 일반 문의에도 주제 값이 따라올 수 있습니다. 개인정보가 아니고 SPEC-0177이 허용하므로 운영자가 2026-12-15에 그대로 두기로 했습니다.

#### Escalation

##### Next Owner

Cloudflare 계정, 비밀값, 데이터 삭제는 운영자가 맡습니다. Worker 코드의 결함은 `api`의 변경으로 고치고 이 절차의 1~3단계로 다시 배포합니다.

##### Recovery or Forward Repair

1. 사이트에서 끄기(가장 먼저, 완전한 되돌리기): `[engagement]`의 `apiBase`와 `turnstileSiteKey`를 비우고 사이트를 릴리스합니다. 세 기능이 화면에서 사라지고 사이트는 API를 부르지 않습니다.
2. 코드 되돌리기: 문제가 된 `api` 변경을 되돌리고 1~3단계로 다시 배포하거나, `npm run wrangler -- rollback`으로 이전 버전을 씁니다.
3. Worker 지우기: 주소가 응답하지 않게 됩니다. 다시 배포하면 돌아옵니다.
4. 데이터베이스 지우기: 조회수, 좋아요와 문의가 모두 사라지고 되돌릴 수 없습니다. 문의를 먼저 내보내고, 운영자의 명시적 승인으로만 합니다.

## 적용과 확인

### 적용 방법

변경이 병합된 뒤 운영자가 1~3단계로 배포하고, 필요할 때 4~6단계를 씁니다. 사이트 설정을 바꾸는 일은 [배포 Runbook](0003-deploy.md)의 릴리스로 공개됩니다.

### 확인 기준

3단계의 응답과 공개 화면의 세 기능이 확인되면 끝난 것입니다. 2026-12-15의 첫 배포와 실제 문의 확인은 SPEC-0178에 기록되었고, 그 결과는 종료된 패키지 이력 REQ-0008에 남아 있습니다.

## 관계와 출처

### 관련 문서

- requires: [REQ-0006](../../01.requirements/0006-full-blog-redesign-ia.md) — 선택형 기능과 정적 사이트의 독립.
- operates: [`api`](../../../api/README.md) — Worker의 API와 로컬 확인.
- relates: [배포 Runbook](0003-deploy.md) — 사이트 설정의 공개.

### 외부 근거

- Wrangler 명령: https://developers.cloudflare.com/workers/wrangler/commands/
- Workers 비밀값: https://developers.cloudflare.com/workers/configuration/secrets/
- Rate Limiting의 근사치 동작: https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/
- Resend의 보관 기간: https://resend.com/security/gdpr
