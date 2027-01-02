---
title: "4중 제로 트러스트 추가 검사 및 후속 불변 제약 검증 보고서"
version: "0.1.1"
type: "reference/audit"
status: "draft"
owner: "doc-governor"
updated: "2027-01-02"
artifact_id: "AUD-0001-m0008"
layer: "references"
scope:
  subject: "workspace"
  layer: "workspace"
---

# 4중 제로 트러스트 추가 검사 및 후속 불변 제약 검증 보고서

## 문서 개요

### 목적과 독자

이 문서는 `buenhyden.github.io` 저장소에서 선행 완료된 `AUD-0001`(`m0001`~`m0007`) 및 PR #386~#391(`dev` `558a72a20a`) 결과물과, 후속 확정된 5대 아키텍처 불변 제약(3대 에이전트 디렉터리·2대 지침 파일 제한, 사용자 승인 최소화 고자율 실행 및 극위험 보안·삭제 통제, 100% 네이티브 언어 구현 검증, 주기적 요청→거버넌스/스킬 전환 파이프라인, 2027.01.01 최신 모델 라인업 실측 바인딩)을 4중 제로 트러스트 기준(① 조사 무누락, ② 조사 무축약·무충돌, ③ 구현 무누락, ④ 구현 무축약·네이티브·실구동)으로 재검사한 증거입니다. 독자는 운영자, `doc-governor`, `agent-runtime-engineer`, `devops-implementer`, `security-analyst`입니다.

### 책임과 적용 범위

대상은 `dev` `558a72a20a` 기준 전체 추적 트리, 로컬 비추적 레거시 경로 여부, `.agents/`, `.claude/`, `.codex/`, `AGENTS.md`, `CLAUDE.md`, `scripts/lib/runtime/**`, `scripts/validation/**`, `.agents/skills/{docs-upkeep,template-feedback}/**`, `.github/workflows/**`입니다. 본 문서는 비규범 감사 증거이며 단독으로 정책 승인이나 병합 권한을 부여하지 않습니다.

## 내용 계약

### 입력과 전제

- 기준 커밋: `dev` `558a72a20a`(PR #386 `SPEC-0016`, PR #387 `docs-upkeep`, PR #388 Windows 이식성·Git 정책 단일화, PR #389 CI 보안·Diff 커버리지·`verify:fast`·야간 배치, PR #390 Zero-Bloat 프루닝·모델 2슬롯 정렬, PR #391 Stage 00 전 문서 33/33 한국어 정본화 반영 완료).
- 실측 명령: `git ls-files`, `git grep`, `agy models`, `node .agents/skills/docs-upkeep/scripts/docs-survey.mjs docs .agents --skip docs/90.references --limit 15`, `npm run verify:fast`, `npm run validate:docs`, `node scripts/validation/validate-agent-imports.mjs`.

### 본문과 규칙

#### Subject

1. **4중 제로 트러스트 검사 축 판정 요약**:
   - **[검사 1 — 조사·정리 무누락]**: 원본 124개 전 항목은 `m0001`~`m0007`에 1:1 매핑 완료되었으며, 후속 5대 불변 제약(3대 폴더·2대 파일 강제 가드, 고자율 보안/삭제 매트릭스 및 질문 예산 충돌, OS 셸 심 2건 진단, 주기적 요청 전환 파이프라인·`workspace-profile.yaml` 부재, 2027.01.01 라이브 모델 실측 검증)을 본 문서(`RV-01`~`RV-08`)로 보완 기록했습니다.
   - **[검사 2 — 조사·정리 무축약·무미흡·무충돌]**: `.agents/governance/interaction-policy.json`의 작업당 질문 상한(`max_questions_per_task: 5`)과 매 요청 무제한 질문 구체화 원칙 간 상충, `model-routing-registry.json`의 `planning`/`frontier` Antigravity 슬롯과 티어 정의 차이, 그리고 로컬 비추적 `.workspace/` 잔존 및 14건 이상 추적 참조를 구체적 파일·행 근거로 식별했습니다.
   - **[검사 3 — 정리 내용 기반 실제 구현 무누락]**: 로컬 특이 항목(Stage 00 33/33 한글화, Zero-Bloat 24 Role / 19 Skill, `verify:fast`, SHA-256 핀 보안 스캔, Diff 커버리지 80%, `high`/`critical` 0일 우회)은 병합 완료되었고, 본 재검사 브랜치에서 3대 폴더·2대 파일 차단 가드(`RV-01`)와 `.claude/settings.json` 시크릿 읽기 차단(`RV-02`)을 즉시 구현했습니다. 공통 코어 8대 잔여 과제(`RV-08`)는 후속 공통 표준 동기화 대기 대상으로 명시 분리했습니다.
   - **[검사 4 — 구현 무축약·무충돌·네이티브 언어 일치 및 실구동]**: 추적 외래 애플리케이션/하네스 스크립트(`.py`/`.rb`/`.go`/`.rs`/`.ps1`) **0건**, 구세대 모델 문자열 **0건**, `agy models` 라이브 4종(`gemini-4-neon`, `gemini-4-carbon`, `gemini-helium`, `gemini-4-hydrogen`) 일치, `docs-upkeep` 실구동(`208 documents, 0 broken links, 0 address leaks`), `template-feedback` 루트 스크립트/테스트 무의존 격리 실측 통과를 확인했습니다.

#### Read Coverage

- 읽은 파일: `package.json`, `AGENTS.md`, `CLAUDE.md`, `.claude/{CLAUDE.md,settings.json}`, `.codex/{config.toml,hooks.json,hook-runner.sh}`, `.agents/{hooks.json,roles/model-routing-registry.json,governance/interaction-policy.json,skills/README.md}`, `.agents/skills/docs-upkeep/{scripts/docs-survey.mjs,references/project.md}`, `.agents/skills/template-feedback/{scripts/template-feedback.mjs,references/project.md}`, `scripts/lib/runtime/{provider-runtime-surface.mjs,workspace-layout.mjs,request-brief.mjs,agent-hook-runtime.mjs}`, `scripts/lib/runtime/agent-hook-runtime/{command-rules.mjs,path-policy.mjs,hook-envelope.mjs}`, `scripts/validation/validate-repository-boundary.mjs`, `scripts/ops/run-global-git-hook.sh`.
- 미관측 한계: 실운영 CI 밖의 다중 워크트리 동시 잠금 경합 및 야간 LLM Eval 실행 비용은 정적·단위 검사만 수행했습니다.

#### Findings

##### Evidence

| Finding ID | Requirement                                                                          | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Classification                                          | Action                                                                                                                                                                                                                                                                                                                                                                               | Owner                    | Acceptance                                                                                                                             |
| ---------- | ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| RV-01      | 3대 폴더(`.agents`/`.claude`/`.codex`)·2대 파일(`AGENTS.md`/`CLAUDE.md`) 강제 가드   | 물리 잔존 검사 결과 `.agent`, `.gemini`, `.cursor`, `.windsurf`, `docs/02.architecture`, `GEMINI.md`, `AGENTS.override.md`, `CLAUDE.local.md`, `CODEX.md` 모두 부재(`False`). 기존 `provider-runtime-surface.mjs`는 루트 3종만 검사했고 `path-policy.mjs` 및 `validate-repository-boundary.mjs`(`verify:fast`)는 미차단 상태였음                                                                                                                                                          | Resolved (브랜치 보강, 병합 대기)                       | `provider-runtime-surface.mjs`에 단일 SSOT(`isForbiddenAgentSurface`, `findPhysicalForbiddenAgentSurfaces`)를 정의해 `path-policy.mjs`(NTFS ADS `::$DATA` 차단 포함, `PreToolUse` 구조화 JSON `deny` exit 0 및 전송 장애 시 exit 2), `hook-envelope.mjs`(열거 가능 셸 쓰기 대상 검사), `validate-repository-boundary.mjs`(`verify:fast`)가 공유하도록 통합하고 단위·통합 테스트 추가 | `agent-runtime-engineer` | `governance-contract.unit.test.ts`, `repository-boundary.unit.test.ts`, `hook-refusal-message.integration.test.ts`, `verify:fast` PASS |
| RV-02      | 승인 최소화 고자율 실행·보안/삭제 통제 및 질문 상한 상충                             | `.claude/settings.json`은 `commit`/`push`/`pr`/`review`/`merge` 허용 및 `rm -rf`/`git push --force`/`git reset --hard`/`.env` 차단을 갖추었으나 `secrets/**`, `*.pem`, `*.key`, `*.p12`, `*.pfx`, `*credentials*` 보호와 `command-expansion.mjs` 셸 노출 대칭성 및 `.claude/provider.md` `CLAUDE.local.md` 문구가 미정렬 상태였음. 또한 `.agents/governance/interaction-policy.json:4`의 `max_questions_per_task: 5`가 요청별 무제한 질문 구체화 원칙과 상충                              | Partial (시크릿·문서 대칭 보강, 병합 대기)              | `.claude/settings.json` `permissions.deny`(`/secrets/**`, `**/secrets/**`, `*.pem`, `*.key`, `*.p12`, `*.pfx`, `*credentials*`), `command-expansion.mjs` `CREDENTIAL_PATH`, `.claude/provider.md`를 대칭 보강. `interaction-policy.json:4` 무제한 질문 정렬, `dev` 자율 병합 가드 vs `main` 배포 승인 경계 및 가드레일 자기 약화 차단은 공통 코어 동기화에서 통합                    | `security-analyst`       | `.claude/settings.json` 검증·`hook-refusal-message.integration.test.ts` PASS 및 후속 공통 코어 충돌 해소                               |
| RV-03      | 100% 네이티브 언어 구현 및 2종 POSIX 셸 심 실사                                      | 추적된 `.py`/`.rb`/`.go`/`.rs`/`.ps1` **0건**. 유일한 셸 파일 2건(`.codex/hook-runner.sh` 117줄, `scripts/ops/run-global-git-hook.sh` 61줄)은 애플리케이션/하네스 로직이 아닌 OS POSIX 훅 부트스트랩 심으로 즉시 Node 26 ESM(`agent-hook-runtime.mjs`) 또는 OS 전역 Git 훅으로 위임함                                                                                                                                                                                                     | Met (예외 근거 문서화 완료)                             | Node 26 ESM / TypeScript 단일 네이티브 원칙 유지; 2종 OS 부트스트랩 심 외 외래 스크립트 유입 0건 유지                                                                                                                                                                                                                                                                                | `devops-implementer`     | `git ls-files` 외래 스크립트 0건 및 `validate:boundary` PASS                                                                           |
| RV-04      | 주기적(`daily`/`weekly` 택일) 요청→거버넌스/스킬 전환 및 `workspace-profile.yaml`    | `scripts/lib/runtime/session-analysis.mjs`(1,238줄)는 SQLite 기반 일일 Asia/Seoul 캐치업 분석 엔진(`analyseWindow`, `runAnalysis`, 펜스 리스, `repeated-instruction` 포함 5종 결정론적 감지기, 후보 리뷰·효과 추적, 90/30일 TTL 정리)을 이미 갖추고 있으나, `workspace-profile.yaml` 선언 매니페스트, `weekly` 주기 선택 설정(정적 블로그 활동성 및 주간 `template-feedback`·주간 보안 배치와 일치), `request-codification-review` 온디맨드 스킬, 30일 미발동 규칙 가지치기 연동은 미구현 | Partial (기존 일일 분석 엔진 보유, 공통 코어 확장 대기) | 후속 공통 표준 동기화 PR에서 기존 `session-analysis.mjs`를 재활용·확장해 `workspace-profile.yaml`(`cadence: "weekly"`, `min_recurrence_threshold: 2`, `stale_rule_prune_days: 30`) 및 `request-codification-review` 스킬을 Node 26 ESM으로 통합                                                                                                                                      | `agent-runtime-engineer` | 주기 전환 단위 테스트 및 스키마 검증 PASS                                                                                              |
| RV-05      | 2027.01.01 최신 모델 라인업 실측 및 라우팅 정합성                                    | 추적 트리 전체 `git grep` 결과 구세대 모델 문자열(`gpt-4/5`, `claude-3/4`, `opus/sonnet/haiku-4`, `gemini-1/2/3`, `o1/o3/o4`) **0건**. `agy models` 라이브 조회 결과 `gemini-4-neon`, `gemini-4-carbon`, `gemini-helium`, `gemini-4-hydrogen` 4종 모두 활성 식별자 일치. 단 `model-routing-registry.json`의 `planning`/`frontier` Antigravity 슬롯과 `harness-routing.json`의 동적 승격(동일 실패 2회) 규약은 미연동                                                                      | Partial (라이브 식별자 검증 완료)                       | 구세대 모델 0건 유지 및 라이브 검증 식별자(`gemini-4-hydrogen` 등) 보존; `harness-routing.json`과 2회 동일 실패 승격 로직은 공통 코어 동기화에서 정합화                                                                                                                                                                                                                              | `agent-runtime-engineer` | `governance-contract.unit.test.ts` 및 `validate-agent-imports.mjs` PASS                                                                |
| RV-06      | 레거시 `.workspace/` 참조 제거 및 3대 폴더 물리 분리                                 | 로컬 비추적 `.workspace/` 디렉터리가 남아 있으며, 추적 파일(`.agents/config/shared-memory-contract.json:8`, `scripts/lib/runtime/workspace-layout.mjs:97`, `.agents/skills/template-feedback/scripts/template-feedback.mjs:17` 등)에 `.workspace/` 참조가 잔존함. `.workspace-tmp/`·`.workspace-memory/`·`.workspace-sessions/` 물리 분리(`COM-03`) 미착수                                                                                                                                | Gap (공통 코어 동기화 대상)                             | `COM-03` 공통 코어 동기화 시 `workspace-layout.mjs`·`shared-memory-contract.json`·`template-feedback.mjs`를 3대 폴더 계약으로 일괄 전환하고 작업 종료 `.workspace-tmp/` 삭제 훅 적용                                                                                                                                                                                                 | `agent-runtime-engineer` | 3대 폴더 계약 테스트 PASS 및 종료 시 `.workspace-tmp/` 잔존 0건                                                                        |
| RV-07      | `/skill-creator` 기반 필수 스킬(`docs-upkeep`, `template-feedback`) 실구동·격리 검증 | `docs-upkeep`(`doc-hygiene-auditor` 별칭) `docs-survey.mjs` 실구동 결과 `208 documents, 1348 KB`, 깨진 링크 `0건`, 개인/내부 주소 노출 `0건`. `template-feedback.mjs` 코드 실사 결과 Node 내장 모듈만 import하며 루트 `scripts/`·`tests/` 참조 **0건** 확인                                                                                                                                                                                                                               | Met                                                     | `docs-upkeep` 정기 실행과 `template-feedback` 스킬 내부 자원 전용 격리 원칙 유지                                                                                                                                                                                                                                                                                                     | `doc-governor`           | `npm run test:unit` (스킬 테스트 포함) 및 `docs-survey.mjs` exit 0                                                                     |
| RV-08      | 후속 공통 표준 동기화 잔여 코어 체크리스트                                           | 선행 Phase 2A에서 의도적으로 중복 발명을 보류한 공통 코어 항목(`COM-03` 3대 폴더, `AI-01` 9대 메모리 승격 게이트, `AI-02` 6대 세션 메커니즘, `AI-03` `RB-YYYYMMDD-SEQ.md` + 다중 예산 상한, `AI-07` 유계 `Stop` 자가 치유 훅, `AI-09`/`AI-40` 15~30개 회귀 Eval·OTel 트레이싱, `SDLC-02`/`AI-64` `independent-evaluator`, `DOC-03` 8대 필드 원자 `tasks.md` 린터)이 미구현 잔여로 확인됨                                                                                                  | Gap (공통 코어 동기화 대기)                             | 공통 표준 지시 수신 시 Node 26 ESM 네이티브로 일괄 동기화(확정된 3대 구조 차이 `git-history-only`·중첩 `00.workspace/02.architecture`·Stage 99 핵심 키 보존)                                                                                                                                                                                                                         | `agent-runtime-engineer` | 공통 표준 동기화 PR의 전체 검증 게이트 및 독립 검수 PASS                                                                               |

- 근거 시점: 2027-01-02 (`dev` `558a72a20a` 및 보강 브랜치 `feat/four-layer-reverification-and-guards`).

##### Conflicts and Gaps

1. **질문 예산 상한 충돌 (`RV-02`)**: `.agents/governance/interaction-policy.json:4`의 `max_questions_per_task: 5`와 `scripts/lib/runtime/agent-hook-runtime/hook-envelope.mjs`의 `questionBudgetDecision`이 매 요청 무제한 질문 구체화 원칙과 충돌합니다. 공통 코어 동기화 단계에서 무제한 요청별 브리프 계약으로 단일화해야 합니다.
2. **금지 표면 가드 미비 (`RV-01` — 본 브랜치 보강, 병합 대기)**: 물리적 금지 폴더·파일은 0건이었으나 기존 검증기와 `PreToolUse`가 중첩 `.agent`/`.gemini`/`.cursor`/`.windsurf`, `docs/02.architecture`, 비허용 마크다운 파일(`AGENTS.override.md`, `CLAUDE.local.md`, `CODEX.md`), Windows NTFS ADS(`::$DATA`)를 일관되게 차단하지 못하던 공백을 단일 SSOT(`provider-runtime-surface.mjs`)로 통합 봉쇄했습니다(편집 도구와 열거 가능 셸 쓰기 대상에 적용되며, 정적 셸 파서가 열거할 수 없는 임의 동적 스크립트 쓰기는 `validate-repository-boundary.mjs` 및 `validate-agent-imports.mjs`가 사후 차단).
3. **공통 코어 동기화 대기 8대 영역 (`RV-04`, `RV-06`, `RV-08`)**: 3대 작업 폴더 물리 분리, 주기적(`weekly`) 요청 전환 파이프라인, `workspace-profile.yaml`, 유계 `Stop` 자가 치유 훅, 8대 필드 원자 `tasks.md` 린터, `independent-evaluator` 계약, 15~30개 회귀 Eval·OTel 트레이싱은 공통 표준 코어 확정본 수신 후 중복 없이 Node 26 ESM으로 동기화합니다.

#### Actions

##### Owners

- `agent-runtime-engineer`: `RV-01`, `RV-04`, `RV-05`, `RV-06`, `RV-08`.
- `security-analyst`: `RV-02`.
- `devops-implementer`: `RV-03`.
- `doc-governor`: `RV-07`.

##### Acceptance Conditions

- 본 브랜치 즉시 보강(`RV-01` 3대 폴더·2대 파일 차단 가드, `RV-02` `.claude/settings.json` 시크릿 거부 규칙)의 단위·통합·계약 테스트, `verify:fast`, `validate:docs`, `validate-agent-imports.mjs`, Hosted CI 및 독립 `code-reviewer` `approve` 통과.

## 적용과 확인

### 적용 방법

`RV-01`과 `RV-02` 시크릿 거부 규칙은 `feat/four-layer-reverification-and-guards` 브랜치에서 즉시 구현·검증하여 `dev`에 통합하며, `RV-02` 질문 상한·자율 병합 가드 및 `RV-04`/`RV-05`/`RV-06`/`RV-08` 공통 코어 항목은 공통 표준 동기화 PR에서 Node 26 ESM 네이티브로 반영합니다.

### 확인 기준

```bash
npm run verify:fast
npm run validate:docs
node scripts/validation/validate-agent-imports.mjs
node scripts/validation/validate-cross-links.mjs
npm run test:unit
npm run test:integration
npm run test:contracts
```

## 관계와 출처

### 관련 문서

- `requires`: [AUD-0001 묶음 안내](./README.md) — 감사 묶음 구조.
- `related`: [m0007 네이티브 스택 및 124개 추적 매트릭스](./m0007-zero-bloat-pruning-and-native-stack.md) — 124개 원본 항목 기준선.
- `related`: [승인 및 보호 작업 정책](../../../00.workspace/04.quality/0003-approval.md) — 보호 작업 및 병합 경계.
- `related`: [유지보수 정책](../../../00.workspace/06.maintenance/0001-maintenance.md) — 종료 정리 및 임시 폴더 삭제 규칙.

### 외부 근거

- [OWASP Top 10 for LLM Applications](https://owasp.org/www-project-top-10-for-large-language-model-applications/) — 에이전트 도구 권한, 시크릿 보호 및 프롬프트 인젝션 방어 기준.
- [NIST AI Risk Management Framework (AI RMF 1.0)](https://www.nist.gov/itl/ai-risk-management-framework) — 위험 등급별 통제 및 거버넌스 기준.
