---
title: "2027-01-03 Antigravity 마스터 에디션 대비 신규·누락·미흡 Delta 전수 감사"
version: "0.1.0"
type: "reference/audit"
status: "draft"
owner: "doc-governor"
updated: "2027-01-03"
artifact_id: "AUD-0001-m0009"
layer: "references"
scope:
  subject: "workspace"
  layer: "workspace"
---

# 2027-01-03 Antigravity 마스터 에디션 대비 신규·누락·미흡 Delta 전수 감사

## 문서 개요

### 목적과 독자

이 문서는 `buenhyden.github.io` 저장소에서 직전 Antigravity 작업(PR #386~#396, `dev` `4f17f5de5d`, `0.26.0`, `AUD-0001` `m0001`~`m0008`)을 마친 기준선 대비, `2027.01.23` 마스터 에디션 명세의 신규 요구사항(AI Agent 전용 4계층 샌드박스 구축·거버넌스·`sandbox:check`, `.worktrees/` 워처/분석기 제외 및 콜드 스타트 부트스트랩, 루트 영구 폴더 `README.md` 및 비추적 화이트리스트 감사, 22대 심층 항목 `#1`~`#22`, `Project-Template` 해시 매니페스트 및 공개 계약 보호)을 4단계 Delta 감사 프로토콜(① 신규 식별·설계, ② 조사 무누락·무축약 재검증, ③ 구현 무누락·네이티브 검증, ④ 공통 표준 vs 저장소 특이 분리)로 전수 대조한 증거입니다. 독자는 운영자, `doc-governor`, `agent-runtime-engineer`, `devops-implementer`, `security-analyst`, `qa-engineer`입니다.

### 책임과 적용 범위

대상은 `dev` `4f17f5de5d` 기준 전체 추적 파일(1,465개), `.agents/`, `.claude/`, `.codex/`, `docs/00.workspace/`, `docs/99.templates/`, `scripts/`, `tests/`, `.github/`, `.husky/`, 루트 설정 파일(`workspace-profile.yaml`, `tsconfig.json`, `vitest.config.ts`, `.oxfmtrc.json`, `.oxlintrc.json`, `package.json`) 및 로컬 3대 런타임 폴더 경계입니다. 본 문서는 비규범 감사 증거이며 단독으로 승인이나 병합 권한을 부여하지 않습니다.

## 내용 계약

### 입력과 전제

- 기준 커밋: `dev` `4f17f5de5d` (PR #394 `2027.01.3` 공통 하네스 채택, PR #395 `main` 발행 배치 동기화, PR #396 `0.26.0` 릴리스 반영 완료).
- 기준 검증 실측: `oxfmt --check`(0), `oxlint` + `hy-ds-guard` + `hy-ds-css`(0), `tsc --noEmit`(0), `validate:boundary`(1,465 files, 0 findings), `validate-secret-allowlist.mjs`(0), `validate-workspace-profile.mjs`(0), `npm run eval:golden`(18/18, 100.0%), `npm run validate:docs`(244/244, 0 findings), `validate-agent-imports.mjs`(PASS), `validate-cross-links.mjs`(PASS).
- 공개 저장소 경계: 본 감사 문서는 공개 저장소에 추적되므로 비공개 호스트 IP, 개인 경로, 시크릿, 외부 스테이징 파일 내용을 일절 포함하지 않습니다.

### 본문과 규칙

#### Subject

1. **신규 추가 및 심층 보강 영역**:
   - **AI Agent 4계층 샌드박스 구축·거버넌스·`sandbox:check`** (§2.5, §6.1, `#7`, `#12`, `#22`): 파일시스템 경계, `Secret-Blind` 환경변수 화이트리스트, 주문형 `Sandbox-as-a-Tool` 러너, `verify:fast` 및 야간 배치 연동 양성·음성 셀프 테스트.
   - **`.worktrees/` 격리 및 워처·분석기 제외·부트스트랩** (§1.2, `#11`, `#13`, `#18`): `tsconfig.json`, `vitest.config.ts`, `.oxfmtrc.json`, `.oxlintrc.json`에서 `.worktrees/`와 3대 런타임 폴더 제외 및 `.worktrees/<id>` 콜드 스타트 초기화 스크립트.
   - **루트 영구 폴더 `README.md` 표준화 및 비추적 폴더 화이트리스트** (§1.3, §6.3, `#5`, `#20`): `.github/README.md`, `.husky/README.md` 보완, `content/`·`public/` 구조적 예외 명문화, `validate-root-layout.mjs` 드리프트·화이트리스트 검사 및 `SessionStart` 크래시 복구.
   - **공통 표준 동기화 매니페스트 및 공개 계약 보호** (§6.1, `#4`, `#9`, `#19`): `.agents/config/template-manifest.json` 3-Way 해시 추적 및 `.agents/config/public-contracts.json` 기반 발행 경계·디자인 시스템 계약 보호.
   - **자율 병합 직렬화·AST 보상 해킹 차단·정형 검수·오염 격리** (`#10`, `#15`, `#16`, `#17`, `#21`, `#22`): `merge-queue.lock` 직렬화 및 트레일러(`Brief-ID`, `Spec-Ref`, `Evaluator-Verdict`), `@babel/parser` 기반 AST 안티탬퍼, `VERDICT/VIOLATIONS/ACTIONABLE_FIXES` 정형 출력 검증, 비신뢰 입력 오염 격리, `harness-routing.json` `hook_policy` 정렬.
   - **문서·레거시 자산 정합성 정리** (§2, §4.3, `#4`): 추적 Legacy/Deprecated 문서 0건 확인 및 Stage 00 문서(`0001-workspace.md`, `0001-maintenance.md`, `0002-environment-charter.md`)의 잔여 `.workspace/` 표현을 3대 런타임 폴더·4계층 샌드박스 기준으로 최신화.

#### Read Coverage

- 읽은 파일: `AGENTS.md`, `CLAUDE.md`, `RTK.md`, `workspace-profile.yaml`, `package.json`, `tsconfig.json`, `vitest.config.ts`, `next.config.ts`, `.oxlintrc.json`, `.oxfmtrc.json`, `.gitignore`, `.gitattributes`, `.agents/{README.md,governance/scopes.md,governance/runtime-entry.md,config/*,skills/{docs-upkeep,template-feedback}/SKILL.md}`, `.claude/settings.json`, `.codex/config.toml`, `.github/workflows/{ci.yml,nightly-security-and-regression.yml}`, `docs/00.workspace/{README.md,01.project/0001-workspace.md,02.architecture/README.md,04.quality/0003-approval.md,05.environment/0002-environment-charter.md,06.maintenance/0001-maintenance.md}`, `docs/90.references/02.audits/0001-workspace-harness-full-audit/{README.md,m0001,m0007,m0008}`, `docs/99.templates/registry.json`, `scripts/validation/{validate-workspace-profile.mjs,validate-repository-boundary.mjs,validate-agent-imports.mjs,validate-atomic-tasks.mjs}`, `scripts/ops/{clean-workspace-tmp.mjs,check-independent-evaluator.mjs,run-golden-evals.mjs,workspace-memory.mjs,antigravity-hook.mjs}`, `scripts/lib/runtime/{workspace-layout.mjs,loop-escalation.mjs,harness-budget.mjs,otel-trace.mjs,provider-runtime-surface.mjs,agent-hook-runtime/*}`.
- 미관측 한계: Windows 네이티브 샌드박스 내 `.git` 쓰기는 OS 샌드박스 정책상 읽기 전용으로 제한되므로 `git worktree add`와 상위 템플릿 허브 동기화 패킷 전달은 호스트 셸에서 검증합니다. 실운영 원격 GitHub Actions 러너의 카나리 실행은 PR 푸시 이후 호스트 CI에서 확인합니다.

#### Findings

##### Evidence

| Finding ID | Requirement                                                                                                               | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                               | Classification | Action                                                                                                                                                                                                                                          | Owner                    | Acceptance                                                                                              |
| ---------- | ------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------- |
| DL-01      | 4계층 AI Agent 샌드박스 구축·거버넌스·`sandbox:check` (§2.5, §6.1, `#7`, `#12`, `#22`)                                    | `workspace-profile.yaml`에 `sandbox:` 블록 부재, `package.json`에 `sandbox:check` 스크립트 부재, 주문형 `Sandbox-as-a-Tool` 러너(`scripts/ops/sandbox-runner.mjs`) 및 `.env.example` 스키마 부재. `docs/00.workspace/05.environment/0002-environment-charter.md`에 4계층 샌드박스·3대 런타임 통합 절 보강 필요                                                                                                                         | Gap            | `workspace-profile.yaml`(`2027.01.23`)·`0002-environment-charter.md`·`.env.example`·`scripts/ops/sandbox-runner.mjs`·`scripts/validation/validate-sandbox.mjs`(`npm run sandbox:check`) 구현 및 `verify:fast`·야간 워크플로 연동                | `agent-runtime-engineer` | `npm run sandbox:check` 양성·음성 셀프 테스트 PASS 및 `verify:fast` PASS                                |
| DL-02      | `.worktrees/`·3대 런타임 폴더 워처/분석기 제외 및 콜드 스타트 부트스트랩 (§1.2, `#11`, `#13`, `#18`)                      | `tsconfig.json` `exclude`가 `["node_modules"]`만 포함, `vitest.config.ts` `exclude`가 `["tests/e2e/**"]`만 포함, `.oxfmtrc.json`·`.oxlintrc.json`에 `.worktrees/`·3대 런타임 폴더 제외 누락. `.worktrees/<id>` 생성·의존성 연결·루트 바인딩 검증 스크립트 부재                                                                                                                                                                         | Gap            | `tsconfig.json`, `vitest.config.ts`, `.oxfmtrc.json`, `.oxlintrc.json`에 `.worktrees/`·3대 런타임 폴더 제외 추가 및 `scripts/ops/worktree-bootstrap.mjs` 구현                                                                                   | `devops-implementer`     | `.worktrees/` 존재 상태에서 `tsc --noEmit`, `oxlint`, `oxfmt --check`, `vitest` 무오염 PASS             |
| DL-03      | 루트 영구 폴더 `README.md` 완성·AI 라우팅 인덱스 및 비추적 폴더 화이트리스트·크래시 복구 (§1.3, §6.3, `#5`, `#20`)        | 추적 영구 루트 폴더 중 `.github/`·`.husky/`에 `README.md` 부재(`content/`는 게시 글 자동 로드, `public/`은 `prebuild` 생성 출력으로 구조적 예외). 루트 비추적 폴더 화이트리스트 검사 및 `SessionStart` 죽은 PID 락·고아 `.workspace-tmp` 복구 모듈 부재                                                                                                                                                                                | Gap            | `.github/README.md`·`.husky/README.md` 작성, `registry.json`·`scopes.md` 등록, `scripts/validation/validate-root-layout.mjs` 및 `scripts/lib/runtime/session-recovery.mjs` 구현                                                                 | `doc-governor`           | `validate-root-layout.mjs`, `validate:docs`, `validate-cross-links.mjs` 및 크래시 복구 단위 테스트 PASS |
| DL-04      | `Project-Template` 3-Way 해시 매니페스트(`#19`) 및 공개 계약 보호(`#4`, `#9`)                                             | `.agents/config/template-manifest.json` 부재 및 `buenhyden.github.io` 공개 계약(`blog-data` 발행 경계·`@buenhyden/design-system`·정적 export 라우트) 단일 매니페스트 부재                                                                                                                                                                                                                                                              | Gap            | `.agents/config/template-manifest.json`(SHA-256 다이제스트 포함) 및 `.agents/config/public-contracts.json` 생성, `validate-workspace-profile.mjs`에서 경로 포함성·스키마·해시 무결성 검증                                                       | `agent-runtime-engineer` | 매니페스트 스키마·해시 검증 PASS                                                                        |
| DL-05      | 병합 직렬화 잠금·트레일러(`#16`), AST 보상 해킹 차단(`#17`), 정형 검수 계약(`#10`), 오염 격리(`#15`), 훅 장애 정책(`#22`) | `check-independent-evaluator.mjs`가 정규식 기반 안티탬퍼만 수행하고 `merge-queue.lock`·리베이스 동기화·트레일러 검증·`VERDICT/VIOLATIONS/ACTIONABLE_FIXES` 스키마 검증 부재. `harness-routing.json`에 `oscillation_breaker_max_repeat`·`hook_policy` 필드 부재                                                                                                                                                                         | Partial        | `@babel/parser` 기반 AST 안티탬퍼 보강, `merge-queue.lock`·리베이스·트레일러 및 `validateEvaluatorOutput` 구현, `harness-routing.json`에 `oscillation_breaker_max_repeat: 2`·`hook_policy` 반영, `0002-environment-charter.md`에 오염 격리 명시 | `security-analyst`       | 신규 단위·Golden Eval 테스트 전수 PASS                                                                  |
| DL-06      | Stage 00 레거시 `.workspace/` 표현 최신화 및 Legacy/Deprecated 전수 점검 (§2, §4.3, `#4`, `#21`)                          | 추적 문서 중 `status: deprecated/retired/superseded/archived` 0건 확인. 단 `0001-workspace.md:67`과 `0001-maintenance.md:49,107`에 레거시 `.workspace/` 단일 임시 폴더 및 `.workspace/template-feedback.json` 구식 표현 잔존                                                                                                                                                                                                           | Partial        | `0001-workspace.md`·`0001-maintenance.md`·`0002-environment-charter.md`를 3대 런타임 폴더 및 `.workspace-memory/template-feedback.json` 기준으로 최신화                                                                                         | `doc-governor`           | `docs-survey.mjs`, `validate:docs`, `validate-cross-links.mjs` 0 findings                               |
| DL-07      | 22대 심층 항목 중 기존 충족 항목 확인 (`#1`, `#2`, `#3`, `#6`, `#8`, `#13`, `#14`, `#21`)                                 | `#1`(`workspace-memory.mjs` `content_digest` + `revalidate` + `renameSync`), `#2`(`command-expansion.mjs` 렉서 파싱), `#3`(로컬 MCP 0건 유지), `#6`(`harness-routing.json` + 18과제 Golden Eval), `#8`(`request-codification-review` 30일 프루닝), `#13`(`workspace-layout.mjs` `git-common-dir`), `#14`(`.gitattributes` LF + 무심볼릭 `.claude/skills/` 미러 검증), `#21`(`WS-ADR-0005` + `validate-cross-links.mjs`) 기존 충족 확인 | Met            | 기존 검증기 유지 및 `workspace-profile.yaml` `2027.01.23`에 명시 연결                                                                                                                                                                           | `agent-runtime-engineer` | `verify:fast`, `eval:golden`, `validate-agent-imports.mjs` PASS                                         |

- 근거 시점: 2027-01-03 (`dev` `4f17f5de5d` 기준 실측 및 격리 워크트리 `.worktrees/delta-20270123` 구현).

##### Conflicts and Gaps

1. **공통 표준(`Project-Template` 허브 통합 대상) vs `buenhyden.github.io` 로컬 특이 분리**:
   - **공통 통일 표준 제안 (HUB 전달)**: 4계층 AI Agent 샌드박스 + `sandbox:check` 규격, `workspace-profile.yaml` `2027.01.23` 스키마, `.worktrees/`·3대 런타임 폴더 분석기 제외(`#18`) 및 `worktree-bootstrap`(`#11`), `.agents/config/template-manifest.json`(`#19`), 루트 폴더 `README.md` + 비추적 화이트리스트 + `SessionStart` 크래시 복구(`#5`, `#20`), `merge-queue.lock` + 리베이스·트레일러(`#16`), AST 안티탬퍼(`#17`), 정형 검수 계약(`#10`), `hook_policy` Fail-Closed/Fail-Safe 분리(`#22`).
   - **`buenhyden.github.io` 로컬 특이 보존**: TypeScript 7.1.x + Node 26 ESM 네이티브 구현(외래 스크립트 0건), Next.js 16.5.3 Static Export(`./out`), `blog-data` 발행 PR 단일 경계(`publication/*`), `@buenhyden/design-system` 3.19.2 계약, Stage 99 `registry.json` 문서 프로필과 중첩 `docs/00.workspace/02.architecture/` 보존(`WS-ADR-0006`), `git-history-only` 은퇴 정책(`WS-ADR-0002`), 무심볼릭 `.claude/skills/` 미러(`materialize-skill-provider-links.mjs`), `content/`·`public/` 루트 `README.md` 구조적 예외.
2. **Stage 99 감사 파일명 규칙 정합**: 마스터 에디션의 날짜형 감사 파일명은 본 저장소 Stage 99 `reference/audit` 프로필(`^docs/90\.references/02\.audits/[0-9]{4}-[^/]+/m[0-9]{4}-[^/]+\.md$`)에 맞춰 `AUD-0001-m0009`(`m0009-2027-01-03-antigravity-delta-audit.md`)로 등록하여 `validate:docs` 정합성을 유지합니다.

#### Actions

##### Owners

- `agent-runtime-engineer`: `DL-01`, `DL-04`, `DL-07`.
- `devops-implementer`: `DL-02`.
- `doc-governor`: `DL-03`, `DL-06`.
- `security-analyst`: `DL-05`.

##### Acceptance Conditions

- 격리 워크트리 `.worktrees/delta-20270123`에서 `DL-01`~`DL-06` 전 항목을 Node 26 ESM / TypeScript 네이티브로 구현하고, `npm run sandbox:check`, `npm run verify:fast`, `npm run eval:golden`, `npm run validate:docs`, `node scripts/validation/validate-agent-imports.mjs`, `node scripts/validation/validate-cross-links.mjs`, `npm run test:unit`, 독립 `code-reviewer` 리뷰 `PASS` 및 `.workspace-tmp/` 완전 삭제를 확인합니다.

## 적용과 확인

### 적용 방법

본 Delta 감사 결과는 상위 템플릿 허브 동기화 프로토콜을 통해 `Project-Template` 허브와 공통 표준·저장소 특이 범위를 정렬하고, `.worktrees/delta-20270123`(`feat/delta-20270123-sandbox-and-guards`)에서 `DL-01`~`DL-06`을 순차 구현·검증합니다.

### 확인 기준

```bash
npm run sandbox:check
npm run verify:fast
npm run eval:golden
npm run validate:docs
node scripts/validation/validate-agent-imports.mjs
node scripts/validation/validate-cross-links.mjs
```

## 관계와 출처

### 관련 문서

- `requires`: [AUD-0001 묶음 안내](./README.md) — 감사 묶음 구조.
- `related`: [m0008 4중 제로 트러스트 추가 검사](./m0008-four-layer-zero-trust-reverification.md) — 직전 Antigravity 기준선 검증 결과.
- `related`: [실행 환경 정책](../../../00.workspace/05.environment/0002-environment-charter.md) — 4계층 AI Agent 샌드박스 및 툴체인 정책.
- `related`: [승인 및 보호 작업 정책](../../../00.workspace/04.quality/0003-approval.md) — 고자율 3분류 매트릭스 및 보호 브랜치 경계.
- `related`: [유지보수 정책](../../../00.workspace/06.maintenance/0001-maintenance.md) — 3대 런타임 폴더 정리 및 보안 0일 우회 정책.

### 외부 근거

- [OWASP Top 10 for Agentic Applications](https://genai.owasp.org/) — 에이전트 도구 최소 권한, 오염 격리 및 공급망 보안 기준.
- [Anthropic Claude Code Sandboxing & Permissions](https://docs.anthropic.com/) — 파일시스템·네트워크 격리 및 주문형 샌드박스 도구화 기준.
- [OpenAI Codex Sandbox Modes](https://developers.openai.com/codex/) — `workspace-write` 샌드박스 및 실행 권한 통제 기준.
