---
title: "네이티브 스택 진단, Zero-Bloat 슬림화 후보 및 124개 항목 추적 매트릭스"
version: "0.4.4"
type: "reference/audit"
status: "draft"
owner: "doc-governor"
updated: "2027-01-02"
artifact_id: "AUD-0001-m0007"
layer: "references"
scope:
  subject: "workspace"
  layer: "workspace"
---

# 네이티브 스택 진단, Zero-Bloat 슬림화 후보 및 124개 항목 추적 매트릭스

## 문서 개요

### 목적과 독자

`buenhyden.github.io` 저장소의 실제 사용 언어·프레임워크·런타임·역할 확정 결과, 외래 런타임 스크립트 0건 검증, 저장소 목적에 비추어 불필요한 거버넌스·역할·스킬·문서 슬림화(Zero-Bloat) 후보 목록, 그리고 124개 전수 감사 항목의 1:1 추적 매트릭스를 종합합니다. 독자는 운영자, `doc-governor`, `agent-runtime-engineer`, `architect`, `devops-implementer`입니다.

### 책임과 적용 범위

본 문서는 `AUD-0001` 감사 묶음의 총괄 색인이자 슬림화(Pruning) 판정 근거입니다. 실제 역할·스킬 삭제는 상위 표준 합의와 `validate-agent-imports.mjs`·Stage 99 동기화가 수반되므로 본 문서만으로 삭제를 집행하지 않습니다.

## 내용 계약

### 입력과 전제

- 저장소 루트: `buenhyden.github.io` (공개 정적 블로그, GitHub Pages 배포 대상 `https://buenhyden.github.io/`).
- 전수 스캔 명령: `git ls-files` (전체 추적 파일 1,431개), 매니페스트(`package.json`, `tsconfig.json`, `next.config.ts`, `vitest.config.ts`, `playwright.config.ts`, `.nvmrc`, `.oxlintrc.json`, `.oxfmtrc.json`, `commitlint.config.ts`).

### 본문과 규칙

#### Subject

1. **확정된 네이티브 스택 및 역할**:
   - **역할·목적**: 독립 공개 한·영 정적 블로그(`https://buenhyden.github.io/`). 게시 콘텐츠는 원천 저장소(`blog-data`)에서 발행 PR(`publication/*`)로만 유입되며, 서버·API·데이터베이스를 두지 않습니다(비즈니스 사이트·API는 `hy-business.web`으로 분리 완료).
   - **주력 언어**: TypeScript `~7.1.2` (`src/**`, `tests/**`, `*.config.ts`) + Node.js `26.x` ESM `.mjs` (`scripts/**`, `.claude/hooks/*.mjs`, `.codex/hook-runner.mjs`, `.github/scripts/*.mjs`).
   - **프레임워크·툴체인**: Next.js `16.5.3` (`output: "export"`), React `19.3.1`, Tailwind CSS `4.3`, `@buenhyden/design-system` `3.19.2`, Oxlint `1.100`, Oxfmt `0.85.0`, Vitest `5.0.5`, Playwright `1.66.1` + `@axe-core/playwright`.
   - **외래 런타임 현황**: 추적된 `.py`, `.rb`, `.go`, `.rs`, `.ps1`, `.bat`, `.cmd` 파일 **0건**. POSIX 셸 래퍼는 `.codex/hook-runner.sh`와 `scripts/ops/run-global-git-hook.sh` 단 2개뿐이며, 모든 하네스 훅·검증기·스킬 스크립트가 100% Node 26 ESM 네이티브로 구현되어 있습니다.

#### Read Coverage

- 읽은 파일: 전체 루트 매니페스트 12종, `.agents/roles/` 역할 정의(기준선 30개 → Phase 2A 통합 후 24개) 및 `model-routing-registry.json`, `.agents/skills/` 스킬(기준선 21개 → Phase 2A 정리 후 19개), `.agents/governance/` 9개 정책, `docs/00.workspace/` 44개 파일, `scripts/` 85개 파일, `.github/workflows/` 6개 파일.
- 미관측 한계: 30개 역할 각각의 최근 90일 실제 호출 빈도 로그는 수집되지 않아 호출 통계 기반 자동 삭제 판정은 수행하지 못했습니다.

#### Findings

##### Evidence

| Finding ID | Requirement                            | Evidence                                                                                                                                                                                                                                                                                      | Classification     | Action                                                                                       | Owner                    | Acceptance                                                                          |
| ---------- | -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | -------------------------------------------------------------------------------------------- | ------------------------ | ----------------------------------------------------------------------------------- |
| ZB-01      | 네이티브 언어 일치 & 외래 런타임 0건   | `git ls-files` 스캔 결과 `.py`/`.rb`/`.go`/`.rs`/`.ps1` **0건**. `docs-upkeep` 및 `template-feedback` 스킬 스크립트도 Node 26 ESM으로 작성됨                                                                                                                                                  | Met                | Node 26 ESM / TypeScript 단일 네이티브 원칙 유지 및 세션 종료 시 `.workspace-tmp/` 완전 삭제 | `devops-engineer`        | 추적 외래 스크립트 0건 및 `validate:boundary` PASS                                  |
| ZB-02      | 불필요 스킬(Zero-Bloat) 프루닝 완료    | `.agents/skills/api-doc-standards/` 및 `.agents/skills/api-security-checklist/` 제거 완료(정적 검색·피드·`rehype-sanitize`·`safe-json-ld.ts` 점검은 `public-boundary-check`로 흡수). `docs-upkeep`은 정식 명칭을 유지하고 `doc-hygiene-auditor` 별칭을 명시해 19개 스킬로 정리                | Resolved           | 현행 19개 스킬 및 `.claude/skills/*` 무심볼릭 미러 일관성 유지                               | `doc-governor`           | `validate-agent-imports.mjs` 및 `materialize-skill-provider-links.mjs --check` PASS |
| ZB-03      | 과잉 Role(Zero-Bloat) 통합 완료        | 마이크로 Role 6종(`backend-implementer`, `info-architect`, `prompt-engineer`, `review-synthesizer`, `template-patcher`, `version-controller`)을 핵심 4종(`frontend-implementer`, `doc-governor`, `agent-runtime-engineer`, `code-reviewer`)으로 통합 완료(30→24 Role, 90→72 공급자 투영 파일) | Resolved           | 24개 Role × 3공급자 투영과 `validate-agent-imports.mjs` 정합성 유지                          | `agent-runtime-engineer` | `validate-agent-imports.mjs` 및 3공급자 투영 일치 PASS                              |
| ZB-04      | 중복 정책 및 일회성 임시 폴더 정리     | `docs/00.workspace/03.process/0006-git-workflow.md`는 PR #388(`3ac1c9b`)에서 `0004-git.md`로 통합·은퇴 완료. 로컬 일회성 임시 폴더(`.workspace-tmp/` 등)는 작업 종료 시 삭제 필수                                                                                                             | Resolved / Partial | 세션 소유 임시 폴더(`.workspace-tmp/` 및 일회성 감사 임시 폴더)를 작업 종료 시 완전 삭제     | `doc-governor`           | `validate-cross-links.mjs` PASS 및 세션 임시 폴더 0건                               |
| ZB-05      | 124개 원본 항목 1:1 전수 추적 매트릭스 | `m0001`~`m0006`에 걸쳐 공통 #1~#3, AI Agent #1~#67+확장, CI/CD #1~#6, QA #1~#4, SDLC #1~#5, 정책 #1~#3+클린업, 문서화 #1~#18 전 항목의 현황·갭·조치 소유자를 누락 없이 매핑 완료                                                                                                              | Complete           | 아래 1:1 추적 표를 후속 Spec·PR 구현 체크리스트의 기준선으로 활용                            | `doc-governor`           | 124개 항목 누락 0건                                                                 |

- 근거 시점: 초기 기준선 2027-01-01(`3ac1c9b`), CI·보안·커버리지·야간 배치 해소 2027-01-01(PR #389 `a141aa6887`), Zero-Bloat 프루닝·모델 정렬 해소 2027-01-02(PR #390 `bfc9d57b91`), Stage 00 전 문서 33/33 한글 정렬 및 구조 차이 3건 확정 2027-01-02(PR #391 `558a72a20a`), 4중 제로 트러스트 추가 검사 및 금지 표면 가드 보강 2027-01-02(`m0008`, `feat/four-layer-reverification-and-guards`).

##### Conflicts and Gaps

###### 124개 원본 항목 1:1 마스터 추적 표

| 영역              | 원본 항목 번호                                                                                                               | 현재 판정                                      | 담당 감사 문서 및 Finding ID                              | 구현 구분 (공통 코어 vs 로컬 특이)                                                                                               |
| :---------------- | :--------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------- | :-------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------- |
| 워크스페이스 공통 | #1 (`00.workspace` vs `.agents` 분리)                                                                                        | Resolved (PR #388 + PR #391)                   | `m0001` `COM-01`                                          | PR #388 언어 규칙 정렬 + PR #391 Stage 00 잔여 19건 한글 정렬 병합 완료(`558a72a20a`) + `.agents/` 영어 표면 분리 유지           |
| 워크스페이스 공통 | #2 (문서 중복·상충 정리, `.gitattributes`/`.gitignore`)                                                                      | Resolved (PR #388)                             | `m0001` `COM-02`                                          | 로컬 완료 (`31b4f99` + `3ac1c9b` `0004-git.md` 통합)                                                                             |
| 워크스페이스 공통 | #3 (`.workspace-tmp`/`.workspace-memory`/`.workspace-sessions` + 폴더 삭제)                                                  | Gap                                            | `m0001` `COM-03`                                          | `.gitignore` 즉시 반영 + 공통 3대 폴더 코어 동기화                                                                               |
| AI Agent          | #1 (공통 `workspace-memory` 9대 대상)                                                                                        | Partial                                        | `m0002` `AI-01`                                           | 영문화 완료(`7940313`) + 공통 9대 승격 게이트 동기화                                                                             |
| AI Agent          | #2, #45, #52 (공통 `workspace-sessions` 6대 요건·영속성·컴팩션)                                                              | Gap                                            | `m0002` `AI-02`, `m0003` `AI-45`/`AI-50`                  | 공통 코어 동기화 (Node 26 ESM 어댑터)                                                                                            |
| AI Agent          | #3, #13, #25, #28, #35, #38, #47 (`request-brief` 1:N·질문 루프·`Tier 0~3 Draft-Commit`)                                     | Gap                                            | `m0002` `AI-03`/`AI-06`, `m0003` `AI-35`/`AI-45`          | 공통 코어 동기화 + 로컬 `Tier 3` 훅 보강                                                                                         |
| AI Agent          | #4 (`.env` 및 샌드박스 점검)                                                                                                 | Partial                                        | `m0002` `AI-04`                                           | 로컬 `.gitignore` 강화 완료 + 환경 정책 보강                                                                                     |
| AI Agent          | #5, #6, #7, #17, #24, #26, #27, #32, #37, #42, #57, #61 (공통/특이 스킬·룰·롤 구분, 모듈화, Zero-Bloat 정리)                 | Partial (프루닝 완료)                          | `m0002` `AI-05`, `m0003` `AI-37`, `m0007` `ZB-02`/`ZB-03` | 로컬 미러·`openai.yaml` 및 승인 프루닝 완료(21→19 스킬, 30→24 Role), 후속 `.agents/local/` 분리 대기                             |
| AI Agent          | #8, #9, #10, #12, #14 (SDLC 설계·구현·Eval·카나리·운영 트레이싱)                                                             | Partial / Gap                                  | `m0002` `AI-06`                                           | 후속 런타임 Spec·PR에서 경량 Node 구현                                                                                           |
| AI Agent          | #11, #15, #18, #48, #49, #51, #62, #63 (4대 훅, 코드 강제, `PreToolUse`, `PostToolUse`/`Stop` 자가 치유, 교정 에러)          | Partial                                        | `m0002` `AI-07`, `m0003` `AI-48`                          | 유계 `Stop` 훅(최대 2회) 및 교정 에러 보강                                                                                       |
| AI Agent          | #16, #55, #56, #60 (전역 지침 ~100줄 목차, 계획 분리, 하위 `AGENTS.md`/`CLAUDE.md` Override, 리뷰 환류)                      | Partial                                        | `m0002` `AI-08`, `m0003` `AI-55`                          | 로컬 루트 52줄 양호 + Override 헤더 표준 보강                                                                                    |
| AI Agent          | #19, #40, #41, #43, #44, #66, #67 (실패 감사, 15~30개 회귀 Eval, Continuous Evals, 단일 변수 벤치, OTel, 하네스 패치 코드화) | Gap                                            | `m0002` `AI-09`, `m0003` `AI-40`                          | PR 0토큰 결정론적 Eval + 야간 회귀 Eval 단계적 구축                                                                              |
| AI Agent          | #20, #36, #39 (2027.01.01 최신 모델×Effort 라우팅 & 자유도 재조정)                                                           | Partial (모델 정렬 완료)                       | `m0002` `AI-09`, `m0003` `AI-36`                          | 로컬 모델 바인딩 2건(`gpt-6.1-terra`, `gemini-4-hydrogen`) 정렬 완료 + 후속 `harness-routing.json` 도입                          |
| AI Agent          | #21, #50, #53, #54 (최소 JIT 주입, 도구 축소, MCP 지연 로딩, 오프로딩)                                                       | Partial                                        | `m0002` `AI-08`, `m0003` `AI-50`                          | 후속 런타임 반영 (로컬 MCP 0건 유지)                                                                                             |
| AI Agent          | #22, #23, #46, #64, #65 (병렬 worktree, 동시성 상한, 다중 예산 상한, 원자 Task 8대 필드, 독립 검수)                          | Gap                                            | `m0002` `AI-08`, `m0003` `AI-45`/`AI-64`                  | `0004-git.md` worktree 규약 반영 완료(`3ac1c9b`) + 후속 런타임 가드                                                              |
| AI Agent          | #29, #30, #31 (Claude / Codex / Antigravity 네이티브 최신화)                                                                 | Partial (대부분 완료)                          | `m0002` `AI-10`                                           | 로컬 즉시 완료(`31b4f99`, `1feaa6c`, `7940313`) + 모델 프로필 최종 정렬                                                          |
| AI Agent          | #33, #34 (`doc-hygiene-auditor`, `template-feedback`, 템플릿 전용 스킬 경계)                                                 | Met                                            | `m0002` `AI-11`                                           | `docs-upkeep` 정식 명칭 유지·`doc-hygiene-auditor` 별칭 명시 완료, `template-feedback` #34 충족                                  |
| AI Agent          | #58, #59 (네이티브 `verify:fast` 단일 검증 & 저소음 테스트 분리)                                                             | Resolved (PR #389)                             | `m0003` `AI-58`                                           | 로컬 구현 완료 (`package.json` `verify:fast`, `a141aa6887`)                                                                      |
| CI/CD             | #1~#6 (AI-Native CI, QA/Commit 거버넌스, 티어드 실행, 중복 방지, 보안·야간 배치)                                             | Resolved (PR #389)                             | `m0004` `CI-01`~`CI-04`                                   | 로컬 구현 완료 (`run-security-scanners.mjs` SHA-256 핀 스캐너, 야간 크론, `a141aa6887`)                                          |
| QA & TEST         | #1~#4 (커버리지 전략·PR Diff Coverage, 중복 방지, 5대 시점, 도메인 특화 QA)                                                  | Resolved (PR #389)                             | `m0004` `QA-01`~`QA-03`                                   | 로컬 구현 완료 (`@vitest/coverage-v8`, Diff Coverage 80%, 야간 배치, `a141aa6887`)                                               |
| 개발 및 SDLC      | #1~#5 (브랜치·워크트리, SDD+TDD+리뷰, 통합 리뷰, 병목 제거, `docs/` SDLC)                                                    | Partial (PR #388+#389; SDLC-02 독립 검수 잔여) | `m0005` `SDLC-01`~`SDLC-03`                               | `0004-git.md` 단일화(`3ac1c9b`) 및 `verify:fast`(`a141aa6887`) 완료; `SDLC-02` 독립 검수(`AI-64`) 잔여                           |
| 정책              | #1~#3 + 임시 폴더 삭제 (시크릿, `High`/`Critical` 0일 즉시 예외, 파일명, 임시 폴더 삭제)                                     | Resolved (PR #389)                             | `m0005` `POL-01`~`POL-03`                                 | 로컬 구현 완료 (`check-security-advisories.mjs`, `0001-maintenance.md`, `a141aa6887`)                                            |
| 문서화            | #1~#18 (`docs/` 트리, `02.architecture` 폐지 확인, Stage 99 템플릿·Lifecycle·언어·Header·링크·다이어그램)                    | Partial (원자 Task 잔여)                       | `m0006` `DOC-01`~`DOC-09`                                 | `02.architecture` 폐지(`5339b17763`), PR #391 Stage 00 33/33 한글화 완료(`558a72a20a`) 및 구조 차이 3건 유지 확정; `DOC-03` 대기 |

#### Actions

##### Owners

- `doc-governor`: `ZB-02`, `ZB-04`, `ZB-05`.
- `agent-runtime-engineer`: `ZB-03`.
- `devops-engineer`: `ZB-01`.

##### Acceptance Conditions

- 로컬 개선(`0004-git.md` 통합, `verify:fast`, CI 보안·PR Diff 커버리지·야간 배치, `high`/`critical` 0일 우회 게이트, Zero-Bloat 프루닝, Stage 00 전 문서 한글 정렬) 검증을 유지하며, 남은 공통 코어 과제(`COM-03`, `AI-01`~`AI-10` 잔여, `m0003` `AI-58` 제외 잔여, `SDLC-02` 잔여, `DOC-03`)는 후속 공통 표준 동기화 PR에서 Node 26 ESM 네이티브로 구현·검증합니다.

## 적용과 확인

### 적용 방법

병합 완료된 로컬 기준선(PR #388 `COM-02`·`COM-01` 언어 규칙·`ZB-04` Git 정책 통합, PR #389 `CI-01`~`CI-04`·`QA-01`~`QA-03`·`POL-01`~`POL-03`·`AI-58`, PR #390 `ZB-02`·`ZB-03`·`AI-09` 모델 바인딩 2건, PR #391 `COM-01`/`DOC-06` Stage 00 잔여 19건 한글 정렬 및 구조 차이 3건 `m0006` `DOC-02`/`04`/`07` 유지 확정 `558a72a20a`)에 이어, `feat/four-layer-reverification-and-guards` 브랜치에서 `m0008` 4중 제로 트러스트 추가 검사(`RV-01`~`RV-08`)와 금지 표면 차단 가드·시크릿 거부 규칙을 보강했습니다(병합 대기). 남은 공통 코어 항목(`m0001` `COM-03`, `m0002` `AI-01`~`AI-10` 잔여, `m0003` `AI-58` 제외 잔여, `m0005` `SDLC-02` 잔여, `m0006` `DOC-03`, `m0008` `RV-04`/`RV-06`/`RV-08`)은 후속 공통 표준 동기화 PR에서 Node 26 ESM 네이티브로 반영합니다.

### 확인 기준

```bash
npm run validate:docs
node scripts/validation/validate-cross-links.mjs
npm run validate:boundary
```

## 관계와 출처

### 관련 문서

- `requires`: [AUD-0001 묶음 안내](./README.md) — 감사 묶음 구조.
- `related`: [m0001 워크스페이스 공통](./m0001-workspace-common-and-folders.md) — 공통 #1~#3.
- `related`: [m0002 AI Agent 핵심](./m0002-ai-agent-harness-core.md) — AI Agent #1~#34.
- `related`: [m0003 AI Agent 심화](./m0003-ai-agent-harness-advanced.md) — AI Agent #35~#67.
- `related`: [m0004 CI/CD 및 QA](./m0004-cicd-and-qa-test.md) — CI/CD #1~#6, QA #1~#4.
- `related`: [m0005 SDLC 및 정책](./m0005-sdlc-and-policies.md) — SDLC #1~#5, 정책 #1~#3.
- `related`: [m0006 문서화 아키텍처](./m0006-documentation-architecture.md) — 문서화 #1~#18.
- `related`: [m0008 4중 제로 트러스트 추가 검사](./m0008-four-layer-zero-trust-reverification.md) — 후속 5대 불변 제약 재검사(`RV-01`~`RV-08`).

### 외부 근거

- [Node.js Documentation](https://nodejs.org/docs/latest/api/) — Node 26 ESM 네이티브 실행 기준.
- [Next.js Static Exports](https://nextjs.org/docs/app/guides/static-exports) — 정적 블로그 `./out` 빌드 경계.
