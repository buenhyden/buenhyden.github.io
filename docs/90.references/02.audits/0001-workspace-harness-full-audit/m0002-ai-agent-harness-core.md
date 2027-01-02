---
title: "AI 에이전트 핵심 하네스 감사 (AI Agent #1~#34)"
version: "0.3.1"
type: "reference/audit"
status: "draft"
owner: "agent-runtime-engineer"
updated: "2027-01-02"
artifact_id: "AUD-0001-m0002"
layer: "references"
scope:
  subject: "workspace"
  layer: "agent"
---

# AI 에이전트 핵심 하네스 감사 (AI Agent #1~#34)

## 문서 개요

### 목적과 독자

AI Agent 영역 #1~#34 항목(공통 메모리·세션·`request-brief`, `.env`·샌드박스, 공통/특이 스킬·룰·롤 구분, SDLC 전 단계 에이전트 거버넌스, 4대 훅, Stop 자가 치유, 2027.01.01 최신 모델 라인업, 3대 공급자 네이티브 최신화, 3대 필수 스킬)을 `buenhyden.github.io` 실제 구현과 1:1 대조한 감사 증거입니다. 독자는 운영자, `agent-runtime-engineer`, `doc-governor`입니다.

### 책임과 적용 범위

`.agents/**`, `.claude/**`, `.codex/**`, `scripts/ops/*.mjs`, `scripts/lib/runtime/*.mjs`, `scripts/setup/*.mjs` 및 관련 Stage 00 정책 문서를 대상으로 합니다.

## 내용 계약

### 입력과 전제

- 기준 커밋: 초기 감사 기준선 `feat/windows-portability-and-policy-sync` (`7940313`, 2027-01-01) 및 Phase 2A 갱신 `feat/phase2a-zero-bloat-and-model-routing` (2027-01-02, `AI-05`/`AI-09`/`AI-10`/`AI-11` 반영).
- 검증기: `scripts/validation/validate-agent-imports.mjs`, `scripts/setup/materialize-skill-provider-links.mjs`, `tests/unit/governance-contract.unit.test.ts`, `tests/integration/session-capture.integration.test.ts`.

### 본문과 규칙

#### Subject

AI Agent #1~#34 전 항목의 구현 충족도, 미흡·누락·충돌·과잉 요소 및 Node 26 ESM 네이티브 구현 적합성.

#### Read Coverage

- 읽은 파일: `.agents/config/shared-memory-contract.json`, `.agents/governance/{agent-operation.md,harness.md,hook-capability-registry.json,interaction-policy.json,runtime-entry.md,scopes.md}`, `.agents/roles/model-routing-registry.json`, `.agents/rules/antigravity-workspace.md`, `.agents/skills/*/SKILL.md`, `.claude/{settings.json,provider.md}`, `.codex/{config.toml,hooks.json,hook-runner.mjs,provider.md}`, `scripts/ops/{agent-hook-runtime.mjs,antigravity-hook.mjs,admit-brief.mjs,session-capture.mjs,workspace-memory.mjs}`.
- 미관측 한계: 각 공급자의 라이브 대화형 세션에서 신규 훅 신뢰·발화 여부는 정적 검사로 증명할 수 없으며 별도 라이브 관찰이 필요합니다.

#### Findings

##### Evidence

| Finding ID | Requirement                                                                | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Classification           | Action                                                                                                                     | Owner                    | Acceptance                                                            |
| ---------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------- | ------------------------ | --------------------------------------------------------------------- |
| AI-01      | #1 공통 `workspace-memory` 9대 대상                                        | `.agents/config/shared-memory-contract.json`을 순수 영문화 완료(한글 0자). `memory.sqlite3`/`sessions.sqlite3`/`analysis.sqlite3`와 `scripts/ops/workspace-memory.mjs` 존재. 단, `facts/`·`shared/`·`handoffs/`·`diagnostics/`·`captures/` 공통 디렉터리 계층과 공급자 네이티브 메모리 브리지 스키마 통일 필요                                                                                                                                                                                      | Partial                  | 공통 표준 확정 후 9대 대상 승격 게이트 및 Node 26 ESM 어댑터 정렬                                                          | `agent-runtime-engineer` | `session-capture.integration.test.ts` 및 승격 게이트 단위 테스트 PASS |
| AI-02      | #2 공통 `workspace-sessions` 6대 요건                                      | 현재 `sessions.sqlite3`가 `.workspace-memory/` 내부에 위치하며 `.workspace-sessions/{session-id}/` 물리 분리, Session RBAC, `locks/{resource}.lock` 리소스 잠금, 구조화 Compaction 요약기가 미구현. CWD/경로 가드는 `path-policy.mjs`로 부분 구현됨                                                                                                                                                                                                                                                 | Gap                      | `.workspace-sessions/` 물리 분리, 세션 RBAC, 원자 락 및 재개 체크포인트를 Node 26 ESM으로 구현                             | `agent-runtime-engineer` | 세션 격리·RBAC·락 단위 테스트 PASS                                    |
| AI-03      | #3, #25, #28 공통 `request-brief` & 질문 구체화 & 자율성/HITL              | `scripts/ops/admit-brief.mjs`와 `interaction-policy.json`이 존재하나, 세션당 1:N `RB-YYYYMMDD-SEQ.md` 표준 양식(7대 섹션 + `native_stack` + `risk_tier` + `budget`)과 통합 `Tier 0~3 Draft-Commit` 강제가 미완                                                                                                                                                                                                                                                                                      | Partial                  | 요청별 질문 구체화 루프와 7대 섹션 `request-brief` 템플릿·Node 검증기 도입                                                 | `agent-runtime-engineer` | 요청별 `RB-*` 생성 및 `Tier 0~3` 분기 테스트 PASS                     |
| AI-04      | #4 `.env` 및 샌드박스 점검                                                 | `.claude/settings.json:29-33`에서 `.env`/`.env.*`/`~/.ssh`/`~/.aws`/`~/.config/gh` 읽기 차단, `.codex/config.toml:9-14`에서 `workspace-write` + `network_access=false` 설정. 단, Windows에서 Claude 네이티브 셸 샌드박스 부재 한계가 `.claude/provider.md`에 기록됨                                                                                                                                                                                                                                 | Partial                  | `.gitignore`에 `*.key`/`*.p12`/`*.pfx` 추가 완료. 비신뢰 입력 격리 경계와 Sandbox-as-a-Tool 기준을 환경 정책에 명시        | `devops-engineer`        | `validate:boundary` 및 시크릿 차단 테스트 PASS                        |
| AI-05      | #5, #6, #7, #17, #24, #26, #27, #32 공통/특이 스킬·룰·롤 구분 및 충돌 정비 | 19개 스킬이 `.agents/skills/`에 존재하고 `agents/openai.yaml` + `.claude/skills/*` 무심볼릭 렌더링 미러 전환 완료. 운영자 승인 프루닝으로 불필요 API 스킬 2종(`api-doc-standards`, `api-security-checklist`) 제거(정적 검색·피드 점검은 `public-boundary-check`로 흡수) 및 마이크로 Role 6종을 핵심 4종(`frontend-implementer`, `doc-governor`, `agent-runtime-engineer`, `code-reviewer`)으로 통합(30→24 Role). 공통 스킬과 로컬 특이 오버레이(`.agents/local/`) 분리는 후속 공통 코어 동기화 대상 | Partial (프루닝 완료)    | 공통 코어 동기화 시 `.agents/local/` 경계 정리                                                                             | `doc-governor`           | `validate-agent-imports.mjs` PASS 및 불필요 자산 0건                  |
| AI-06      | #8, #9, #10, #12, #13, #14 SDLC 전 단계 AI 거버넌스                        | 설계(#8)·구현(#9) 기본 틀은 `.agents/governance/harness.md`에 존재하나, 골든 Eval/궤적/레드티밍(#10), 프롬프트·스킬·모델 번들 카나리 배포(#12), 1차 보안·스타일 리뷰 후 프로덕션/외부 변경 훅 보류(#13), OTel 트레이싱·실패 로그 플라이휠(#14) 규범이 미흡                                                                                                                                                                                                                                          | Gap                      | Stage 00 정책 및 `.agents/governance/harness.md`에 6단계 AI 거버넌스와 `Tier 3` 훅 보류(Hold) 기준 명문화                  | `architect`              | 문서 프로필·교차 링크 PASS 및 `Tier 3` 훅 차단 테스트 PASS            |
| AI-07      | #11, #15, #18 4대 훅·코드 강제·`Stop` 자가 치유 루프                       | `PreToolUse`/`PermissionRequest` 차단(#18)과 `PostToolUse` 관찰/단일 파일 검사는 구현됨. 단, `Stop` 훅은 `turn-capture` 비동기 관찰만 수행하며 유계(최대 2회·동일 실패 해시 중단·`stop_hook_active` 가드) 자가 치유 루프(#11)와 opt-in 자동 포맷이 미구현                                                                                                                                                                                                                                           | Partial                  | 유계 `Stop` 자가 치유 루프(최대 2회·동일 실패 해시 중단·변경 범위 빠른 단위 테스트 `<=15s`)를 Node 26 ESM 훅 런타임에 구현 | `agent-runtime-engineer` | `Stop` 훅 루프 중단·재시도 상한 단위 테스트 PASS                      |
| AI-08      | #16, #21, #22, #23 전역 지침·JIT 주입·병렬 워크트리·동시성 상한            | 루트 `AGENTS.md`(52줄)와 작업 루트 `AGENTS.md`/`CLAUDE.md` 체계가 간결히 동작 중. 단, 반복 리뷰 실수 환류 체크리스트, `tasks.md` 기반 병렬 `git worktree` 격리 절차(#22) 및 `max_parallel_agents` 자원 상한(#23) 설정 파일 부재                                                                                                                                                                                                                                                                     | Partial                  | `harness-routing.json`에 `max_parallel_agents` 선언, `0004-git.md`에 병렬 worktree 규약 통합                               | `doc-governor`           | 설정 스키마 검증 및 워크트리 가드 테스트 PASS                         |
| AI-09      | #19, #20 지속적 평가(Continuous Evals) & 2027.01.01 모델 라우팅            | `.agents/evaluations/`가 비어 있어 회귀 Eval(#19) 미구현. `.agents/roles/model-routing-registry.json`의 2027.01.01 4계층 모델 바인딩(`codex.balanced` → `gpt-6.1-terra`, `antigravity.fast` → `gemini-4-hydrogen` — `agy models` 실측 기준) 정렬 완료                                                                                                                                                                                                                                               | Partial (모델 정렬 완료) | `harness-routing.json` 도입, PR 0토큰 결정론적 하네스 Eval + 야간 회귀 Eval 구축                                           | `agent-runtime-engineer` | 모델 라우팅 계약 테스트 및 Eval 러너 PASS                             |
| AI-10      | #29, #30, #31 3대 공급자 네이티브 최신화                                   | Claude(`.claude/skills/*` 무심볼릭 미러, `onFailure: "block"`), Codex(`.codex/hooks.json` 경량화 및 하위 폴더 대응 `commandWindows`, 19개 `agents/openai.yaml`), Antigravity(`.agents/rules/antigravity-workspace.md` 추가, 11개 닫힌 루트; `GEMINI.md`는 `WS-AD-0002` 및 `provider-runtime-surface.mjs`에 따라 물리 부재 유지) 완료. 단, `.claude/rules/`·`.codex/config.toml` 모델 프로필/MCP 필터 정렬 잔여                                                                                      | Partial                  | 3대 공급자 최신 설정(2027.01.01 모델 프로필·자동 압축 임계치·MCP 지연 로딩)을 후속 런타임 PR에서 일괄 반영                 | `agent-runtime-engineer` | `validate-agent-imports.mjs` PASS                                     |
| AI-11      | #33 `doc-hygiene-auditor`, #34 `template-feedback`, 템플릿 이슈 스킬 경계  | `docs-upkeep` 스킬이 `active` 승격·병합(`a278608f89`)되었으며 정식 명칭 `docs-upkeep` 유지 및 `doc-hygiene-auditor` 별칭 명시 완료(중복 스킬 미생성). `template-feedback`은 스킬 내부 `scripts/references/assets/examples`만 사용(루트 `scripts`/`tests` 미사용 — #34 충족). 템플릿 저장소 전용 이슈 분류 스킬은 본 정적 블로그 대상 아님(제외 유지)                                                                                                                                                | Met                      | 현행 `docs-upkeep`(Node 26 ESM) 및 자급자족 `template-feedback` 유지                                                       | `doc-governor`           | 스킬 계약 테스트 및 `validate-agent-imports.mjs` PASS                 |

- 근거 시점: 초기 기준선 2027-01-01(`feat/windows-portability-and-policy-sync` `7940313`), Phase 2A 갱신 행(`AI-05`, `AI-09`, `AI-10`, `AI-11`) 2027-01-02(`feat/phase2a-zero-bloat-and-model-routing`).

##### Conflicts and Gaps

1. **Antigravity 훅 경로 정책 결함**: `scripts/lib/runtime/path-policy.mjs`가 저장소 루트 외부 경로 쓰기를 일괄 차단해 Antigravity 런타임 아티팩트 디렉터리 쓰기까지 막히는 실관측 결함이 존재합니다(후속 공통 훅 개선 과제).
2. **모델 매핑 정렬 완료**: `.agents/roles/model-routing-registry.json`의 `codex.balanced`를 `gpt-6.1-terra`로, `antigravity.fast`를 `gemini-4-hydrogen`(`agy models` 실측 ID `gemini-4-hydrogen-low`)으로 정렬 완료했습니다.
3. **`docs-upkeep` 정식 명칭 확정**: `docs-upkeep`을 정식 이름으로 유지하고 `doc-hygiene-auditor` 별칭을 명시해 중복 스킬 없이 단일화했습니다.

#### Actions

##### Owners

- `agent-runtime-engineer`: `AI-01`, `AI-02`, `AI-03`, `AI-07`, `AI-09`, `AI-10`.
- `doc-governor`: `AI-05`, `AI-08`, `AI-11`.
- `architect` / `devops-engineer`: `AI-04`, `AI-06`.

##### Acceptance Conditions

- 각 항목이 Node 26 ESM 네이티브 구현체와 단위·통합 테스트로 검증되고 `validate-agent-imports.mjs` 및 `validate:boundary`가 0 findings로 통과해야 합니다.

## 적용과 확인

### 적용 방법

공통 런타임 항목(`AI-01`, `AI-02`, `AI-03`, `AI-07`, `AI-11`)과 저장소 특이 정비(`AI-04`, `AI-05`, `AI-08`, `AI-09`, `AI-10`)는 운영자 승인을 거쳐 Node 26 ESM 전용 PR로 순차 반영합니다.

### 확인 기준

```bash
node scripts/validation/validate-agent-imports.mjs
node scripts/setup/materialize-skill-provider-links.mjs --check
npm run test:unit
```

## 관계와 출처

### 관련 문서

- `requires`: [AUD-0001 묶음 안내](./README.md) — 감사 묶음 구조.
- `related`: [AI Agent 심화 감사 (m0003)](./m0003-ai-agent-harness-advanced.md) — #35~#67 심화 하네스 항목.
- `related`: [멀티 공급자 에이전트 런타임 아키텍처](../../../00.workspace/02.architecture/01.descriptions/0002-agent-runtime-and-hooks.md) — 런타임 구조 기준선.

### 외부 근거

- [Claude Code Hooks Reference](https://code.claude.com/docs/en/hooks) — Claude 훅 이벤트 및 `onFailure: "block"` 계약.
- [OpenAI Codex Agent Skills](https://developers.openai.com/codex/skills) — `agents/openai.yaml` 인터페이스 스키마.
- [Antigravity Subagents Documentation](https://antigravity.google/docs/subagents) — Antigravity 규칙·서브에이전트 발견 계약.
