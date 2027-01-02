---
title: "4중 제로 트러스트 추가 검사 및 후속 불변 제약 검증 보고서"
version: "0.1.2"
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

| Finding ID | Requirement                                                                          | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Classification                          | Action                                                                                                               | Owner                    | Acceptance                                                                                                                             |
| ---------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| RV-01      | 3대 폴더(`.agents`/`.claude`/`.codex`)·2대 파일(`AGENTS.md`/`CLAUDE.md`) 강제 가드   | PR #392(`15e705ebc7`)에서 `provider-runtime-surface.mjs` 단일 SSOT(`isForbiddenAgentSurface`, `findPhysicalForbiddenAgentSurfaces`)를 `path-policy.mjs`(NTFS ADS `::$DATA` 차단 포함), `hook-envelope.mjs`(열거 가능 셸 쓰기 검사), `validate-repository-boundary.mjs`(`verify:fast`)에 통합 병합 완료                                                                                                                                                                            | Resolved (PR #392 `15e705ebc7`)         | 단일 SSOT 10종 금지 표면 차단 및 단위·통합 테스트 유지                                                               | `agent-runtime-engineer` | `governance-contract.unit.test.ts`, `repository-boundary.unit.test.ts`, `hook-refusal-message.integration.test.ts`, `verify:fast` PASS |
| RV-02      | 승인 최소화 고자율 실행·보안/삭제 통제 및 질문 상한 상충                             | PR #392(`15e705ebc7`)에서 `.claude/settings.json` 시크릿 거부 규칙·`command-expansion.mjs` `CREDENTIAL_PATH`·`.claude/provider.md` 대칭 보강 완료. `feat/phase2b-common-standard-sync`에서 `interaction-policy.json`(`3.0.0`, `unlimited_per_request: true`)·`hook-envelope.mjs` 무제한 질문 정렬, `0003-approval.md` 3분류 매트릭스 및 `check-independent-evaluator.mjs` 4조건 `dev` 자율 병합 게이트 구현(병합 대기)                                                            | Resolved (PR #392 + Phase 2B 병합 대기) | `main`/`publication/*` 명시적 승인 경계, `dev` 4조건 자율 병합 및 무제한 질문 구체화 유지                            | `security-analyst`       | `phase2b-common-standard.unit.test.ts`, `hook-refusal-message.integration.test.ts` PASS                                                |
| RV-03      | 100% 네이티브 언어 구현 및 2종 POSIX 셸 심 실사                                      | 추적된 `.py`/`.rb`/`.go`/`.rs`/`.ps1` **0건**. 유일한 셸 파일 2건(`.codex/hook-runner.sh` 117줄, `scripts/ops/run-global-git-hook.sh` 61줄)은 애플리케이션/하네스 로직이 아닌 OS POSIX 훅 부트스트랩 심으로 즉시 Node 26 ESM(`agent-hook-runtime.mjs`) 또는 OS 전역 Git 훅으로 위임함                                                                                                                                                                                             | Met (예외 근거 문서화 완료)             | Node 26 ESM / TypeScript 단일 네이티브 원칙 유지; 2종 OS 부트스트랩 심 외 외래 스크립트 유입 0건 유지                | `devops-implementer`     | `git ls-files` 외래 스크립트 0건 및 `validate:boundary` PASS                                                                           |
| RV-04      | 주기적(`daily`/`weekly` 택일) 요청→거버넌스/스킬 전환 및 `workspace-profile.yaml`    | `scripts/lib/runtime/session-analysis.mjs`(1,238줄) 일일 SQLite 분석 엔진에 더해 `feat/phase2b-common-standard-sync`에서 루트 `workspace-profile.yaml`(`2027.01.3`, `cadence: "weekly"`, `min_recurrence_threshold: 2`, `stale_rule_prune_days: 30`), `validate-workspace-profile.mjs`, 자립형 `request-codification-review` 스킬 및 단위 테스트 구현(병합 대기)                                                                                                                  | Resolved (Phase 2B 구현, 병합 대기)     | `workspace-profile.yaml`·`request-codification-review` 주간 주기 및 30일 미발동 규칙 가지치기 유지                   | `agent-runtime-engineer` | `validate-workspace-profile.mjs` 및 `codification-review.test.mjs` PASS                                                                |
| RV-05      | 2027.01.01 최신 모델 라인업 실측 및 라우팅 정합성                                    | 추적 트리 전체 `git grep` 결과 구세대 모델 문자열(`gpt-4/5`, `claude-3/4`, `opus/sonnet/haiku-4`, `gemini-1/2/3`, `o1/o3/o4`) **0건**. `agy models` 라이브 4종(`gemini-4-neon`, `gemini-4-carbon`, `gemini-helium`, `gemini-4-hydrogen`) 일치. `feat/phase2b-common-standard-sync`에서 `.agents/config/harness-routing.json` 및 2회 동일 실패 지문 승격(`loop-escalation.mjs`) 구현(병합 대기)                                                                                    | Resolved (Phase 2B 구현, 병합 대기)     | 구세대 모델 0건, 라이브 검증 식별자 및 2회 동일 실패 승격 유지                                                       | `agent-runtime-engineer` | `governance-contract.unit.test.ts` 및 `phase2b-common-standard.unit.test.ts` PASS                                                      |
| RV-06      | 레거시 `.workspace/` 참조 제거 및 3대 폴더 물리 분리                                 | `feat/phase2b-common-standard-sync`에서 `workspace-layout.mjs`, `shared-memory-contract.json`, `clean-workspace-tmp.mjs`(Stop 훅 연동), `template-feedback.mjs`(`.workspace-memory/template-feedback.json` + 레거시 읽기 폴백), `antigravity-workspace.md`를 `.workspace-tmp/`·`.workspace-memory/`·`.workspace-sessions/` 3대 폴더 계약으로 전환 완료(병합 대기)                                                                                                                 | Resolved (Phase 2B 구현, 병합 대기)     | 3대 폴더 계약 및 Stop 시 `.workspace-tmp/` 폴더 자체 삭제 유지                                                       | `agent-runtime-engineer` | `phase2b-common-standard.unit.test.ts`, `template-feedback.test.mjs` PASS                                                              |
| RV-07      | `/skill-creator` 기반 필수 스킬(`docs-upkeep`, `template-feedback`) 실구동·격리 검증 | `docs-upkeep`(`doc-hygiene-auditor` 별칭) `docs-survey.mjs` 실구동 결과 `208 documents, 1348 KB`, 깨진 링크 `0건`, 개인/내부 주소 노출 `0건`. `template-feedback`은 루트 `scripts/`·`tests/` 참조 **0건** 격리 및 `references`/`assets`/`examples` 영문화 완료(병합 대기)                                                                                                                                                                                                         | Met                                     | `docs-upkeep`, `template-feedback`, `request-codification-review` 3대 스킬 격리 및 미러 일관성 유지                  | `doc-governor`           | `npm run test:unit` (전 스킬 테스트 포함) 및 `validate-agent-imports.mjs` PASS                                                         |
| RV-08      | Phase 2B 공통 표준 동기화 코어 체크리스트                                            | `feat/phase2b-common-standard-sync`에서 3대 폴더·`clean-workspace-tmp.mjs`, 6대 세션 기둥·`RB-YYYYMMDD-SEQ.md`·무제한 질문 구체화, 4축 예산·동시성(`max_parallel_agents: 4`), 유계 `Stop` 자가 치유(`<=2`회·`<=15s`), opt-in `PostToolUse` 자동 포맷, Anti-Tamper 독립 검수·4조건 `dev` 자율 병합 게이트, OTel JSONL 트레이싱, 18과제 결정론적 Golden Eval, 8필드 원자 `tasks.md` 린터, Fail-Closed `secret-scan-allowlist.json`(exit 2)을 Node 26 ESM 네이티브로 구현(병합 대기) | Resolved (Phase 2B 구현, 병합 대기)     | 확정된 3대 구조 차이(`git-history-only`·중첩 `00.workspace/02.architecture`·Stage 99 핵심 키) 및 공개 경계 보존 유지 | `agent-runtime-engineer` | `verify:fast`, `eval:golden`, `test:unit`, `test:contracts`, `test:integration`, Hosted CI 및 독립 검수 PASS                           |

- 근거 시점: 2027-01-02 (`dev` `15e705ebc7` PR #392 병합 완료 및 `feat/phase2b-common-standard-sync` 워크트리 구현 반영).

##### Conflicts and Gaps

1. **질문 예산 상한 충돌 해소 (`RV-02` — Phase 2B 구현, 병합 대기)**: `.agents/governance/interaction-policy.json`(`3.0.0`)과 `hook-envelope.mjs`를 요청별 무제한 질문 구체화로 정렬했습니다.
2. **금지 표면 가드 봉쇄 완료 (`RV-01` — PR #392 `15e705ebc7` 병합 완료)**: 단일 SSOT(`provider-runtime-surface.mjs`)로 편집 도구·열거 가능 셸 쓰기·정적 경계 검증기 전 계층을 통합 봉쇄했습니다.
3. **Phase 2B 공통 표준 코어 구현 완료 (`RV-04`, `RV-06`, `RV-08` — 병합 대기)**: 3대 폴더 물리 분리, 주간 `request-codification-review` 파이프라인, `workspace-profile.yaml`, 유계 `Stop` 자가 치유, 8대 필드 원자 `tasks.md` 린터, `check-independent-evaluator.mjs`, 18과제 Golden Eval, OTel JSONL 트레이싱, Fail-Closed `secret-scan-allowlist.json`(exit 2)을 Node 26 ESM 네이티브로 구현했습니다.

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
