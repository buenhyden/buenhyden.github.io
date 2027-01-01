---
title: "AI 에이전트 심화 하네스 감사 (AI Agent #35~#67 및 확장)"
version: "0.2.0"
type: "reference/audit"
status: "draft"
owner: "agent-runtime-engineer"
updated: "2027-01-01"
artifact_id: "AUD-0001-m0003"
layer: "references"
scope:
  subject: "workspace"
  layer: "agent"
---

# AI 에이전트 심화 하네스 감사 (AI Agent #35~#67 및 확장)

## 문서 개요

### 목적과 독자

AI Agent 심화 영역 #35~#67 및 확장 요건(요청별 질문 구체화 루프, 모델×Effort·자유도 재조정, 실패 감사·회귀 Eval·단일 변수 벤치마킹, OTel 트레이싱, 다중 예산 상한, `Tier 0~3 Draft-Commit`, `verify:fast`, 저소음 테스트, 루트·하위 `AGENTS.md`/`CLAUDE.md` Override, 컴팩션·오프로딩·도구 축소·MCP 지연 로딩, 병렬 worktree·원자 Task 8대 필드, 독립 검수 에이전트, 7대 안전장치, 요청→하네스 지속 승격)을 전수 감사한 문서입니다. 독자는 운영자, `agent-runtime-engineer`, `qa-engineer`, `doc-governor`입니다.

### 책임과 적용 범위

하네스 스크립트(`scripts/ops/`, `scripts/lib/runtime/`, `scripts/validation/`), 루트/하위 `AGENTS.md`·`CLAUDE.md`, `package.json`, `vitest.config.ts`, `docs/03.specs/` Task 양식을 대상으로 합니다.

## 내용 계약

### 입력과 전제

- 기준 커밋: `feat/windows-portability-and-policy-sync` (`7940313`).
- 본 저장소는 100% TypeScript / Node 26 ESM 네이티브 스택이므로 모든 하네스 심화 도구는 Node 26 ESM(`.mjs`/`.ts`)로 구현합니다.

### 본문과 규칙

#### Subject

AI Agent #35~#67 및 7대 안전장치(Anti-Tampering, Prompt Cache Prefix Pinning, Untrusted Input Boundary, Git Checkpoint Rollback, Loop Fingerprinting Dynamic Escalation, Tool Output Token Ceiling, `harness-manifest.json` Drift Check) 충족도.

#### Read Coverage

- 읽은 파일: `AGENTS.md`, `CLAUDE.md`, `{src,scripts,tests,docs}/AGENTS.md`, `package.json`, `vitest.config.ts`, `scripts/lib/runtime/{command-rules.mjs,powershell-translate.mjs,path-policy.mjs}`, `scripts/ops/agent-hook-runtime.mjs`, `docs/99.templates/02.templates/03.specs/task.template.md`.
- 미관측 한계: OTel 수집기 연동 및 장시간 멀티 에이전트 병렬 워크트리 부하 시험은 미실시입니다.

#### Findings

##### Evidence

| Finding ID | Requirement                                                                           | Evidence                                                                                                                                                                                                                                                                                                                                                    | Classification  | Action                                                                                                                                 | Owner                    | Acceptance                                                     |
| ---------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | -------------------------------------------------------------- |
| AI-35      | #35, #38 요청별 질문 구체화(세션당 제한 없음) & 요청→하네스 지속 승격                 | `.agents/governance/interaction-policy.json`이 모호성 질문 규칙을 두나, 동일 세션 내 매 신규 요청마다 `request-brief`를 1:N 생성하고 7번 섹션에서 Skill/Rule/Hook 승격 여부를 판정하는 강제 절차가 부재                                                                                                                                                     | Gap             | `request-brief` 1:N 스키마와 요청→하네스 승격 체크리스트를 공통 정책 및 `admit-brief.mjs`에 반영                                       | `agent-runtime-engineer` | 매 요청 `RB-*` 생성 및 승격 판정 검증 PASS                     |
| AI-36      | #36, #39 추론 강도(Effort) 최적화 및 모델 교체 시 자유도 재조정                       | `model-routing-registry.json`이 `effort`를 매핑하나 동일 오류 루프 2회 감지 시 동적 승격(Loop Fingerprinting)과 모델 교체 시 과잉 절차 제거·재보정 절차가 부재                                                                                                                                                                                              | Partial         | `.agents/config/harness-routing.json` 도입(2027.01.01 4계층 + 루프 지문 2회 승격) 및 모델 업그레이드 재보정 체크 추가                  | `agent-runtime-engineer` | 라우팅·승격 단위 테스트 PASS                                   |
| AI-37      | #37, #42, #57 불필요 구성요소 과감 제거 및 하네스 패치 코드화                         | 30개 Role(90개 생성 파일)과 정적 블로그 미사용 API 스킬 2종이 잔존. 반면 `audit-lifecycle-transitions.mjs` 병합 결함을 즉시 단위 테스트 4건으로 코드화한 사례(`bc0ff5e`)는 #42/#67 모범 사례임                                                                                                                                                              | Partial / Bloat | 미발동 훅·미사용 API 스킬·과잉 Role 정기 가지치기 기준 수립 및 반복 실패 테스트·린트 자동 코드화 명문화                                | `doc-governor`           | 슬림화 목록 승인 후 `validate-agent-imports.mjs` PASS          |
| AI-40      | #40, #41, #43, #44, #66, #67 실패 감사·15~30개 회귀 Eval·단일 변수 벤치·OTel 트레이싱 | `.agents/evaluations/`에 실제 회귀 Eval 케이스 0건. 세션 캡처(`sessions.sqlite3`)는 존재하나 OpenTelemetry GenAI 트레이싱 및 토큰/훅 차단/재시도 루프 계측 대시보드·단일 변수 벤치마크 러너 부재                                                                                                                                                            | Gap             | PR 0토큰 결정론적 하네스 Eval(훅·경계·문서·스킬 계약)과 야간 15~30개 Golden Dataset 회귀 평가 + 경량 Node OTel 트레이스 훅 단계적 구축 | `qa-engineer`            | 결정론적 Eval 스위트 CI PASS 및 회귀 기록 발행                 |
| AI-45      | #45, #46, #47 영속성·다중 예산 상한·`Tier 0~3 Draft-Commit`                           | `agent-hook-runtime.mjs`는 1회 호출 타임아웃(`10s`)만 제한하며, 작업 단위 `max_steps`/`max_wall_time_sec`/`max_tokens`/`max_cost_usd` 예산 상한과 Git 체크포인트 롤백, `Tier 0~3 Draft-Commit` 통합 게이트가 부재                                                                                                                                           | Gap             | 세션 상태 파일 영속화, 다중 예산 상한 가드, Git 체크포인트 롤백, `Tier 3` 훅 보류 게이트를 Node 26 ESM으로 구현                        | `agent-runtime-engineer` | 예산 초과 우아 종료 및 `Tier 3` 보류 단위 테스트 PASS          |
| AI-48      | #48, #49, #51, #62, #63 결정론적 훅·사전 차단·사후/종료 검증·교정 에러                | `PreToolUse`(`command-rules.mjs`, `powershell-translate.mjs`)는 `rm -rf`, 강제 푸시, `main`/`dev` 직접 푸시, `gh pr merge --admin`, 시크릿 읽기를 종료 코드 `2`로 차단. 단, 에러 메시지가 구체적 수정 대안(#51)을 충분히 제시하지 못하며 `Stop` 자가 치유(#63)와 자동 포맷(#49)이 미연결                                                                    | Partial         | 거부 메시지에 구체적 수정 명령·대안을 포함하도록 보강하고 유계 `Stop` 검증 훅(최대 2회) 연결                                           | `agent-runtime-engineer` | `hook-refusal-message.integration.test.ts` 교정 안내 검증 PASS |
| AI-50      | #50, #52, #53, #54 도구 축소·구조화 컴팩션·MCP 지연 로딩·오프로딩                     | 프로젝트 `.mcp.json`은 미사용(MCP 오염 없음). `PreCompact`/`PostCompact` 훅은 복구 안내만 출력하며 80% 임계치 구조화 컴팩션 요약기(#52), 대용량 로그 `.workspace-tmp/` 오프로딩 래퍼(#54), 도구 사용/비사용 명세(#50)가 미완                                                                                                                                | Partial         | `.workspace-tmp/` 출력 상한 래퍼와 구조화 컴팩션 요약기, MCP 지연 로딩 정책을 공통 코어 표준과 정렬                                    | `agent-runtime-engineer` | 오프로딩·컴팩션 단위 테스트 PASS                               |
| AI-55      | #55, #56, #60, #61 ~100줄 목차·계획 분리·하위 `AGENTS.md` Override·반복 절차 스킬화   | 루트 `AGENTS.md`(52줄, 프롬프트 캐시 안정적) 및 9개 작업 루트 `AGENTS.md`+`CLAUDE.md`(`@AGENTS.md`)가 우수함. 단, 하위 `AGENTS.md`에 명시적 `<!-- MODE: EXTENDS ... -->` Override 헤더와 루트 불변 안전 규칙 덮어쓰기 방지 검증이 없음                                                                                                                      | Partial         | 하위 `AGENTS.md`에 Override 범위 헤더 표준화 및 루트 불변 가드 유지 검증 추가                                                          | `doc-governor`           | `validate-agent-imports.mjs` PASS                              |
| AI-58      | #58, #59 네이티브 초고속 단일 검증 `verify:fast` & 저소음 테스트 분리                 | `package.json`에 `lint`, `format:check`, `typecheck`, `test:unit`, `test:integration`, `test:e2e`가 분리되어 있으나 에이전트가 수정 직후 1회 호출할 단일 초고속 진입점 `npm run verify:fast`와 Vitest 저소음 리포터 기본화가 부재                                                                                                                           | Gap             | `package.json`에 `verify:fast` (`format:check`, `lint`, `typecheck`, `validate:boundary`, 빠른 단위 테스트 `--reporter=dot`) 즉시 추가 | `devops-implementer`     | `npm run verify:fast` 로컬 실행 PASS (`<=20s` 목표)            |
| AI-64      | #64, #65 병렬 `git worktree`·원자 Task 8대 필드·독립 검수 에이전트                    | `docs/99.templates/02.templates/03.specs/task.template.md`는 실행 항목/증거/수용 표를 갖추나, `Risk Tier`·`Depends On`·`Design Ref`·`Context Inputs`·`Allowed Touch Paths`·`Deterministic Verify Command`·`Done Criteria` 8대 원자성 필드 강제 린터와 `independent-evaluator` 전용 검수 에이전트(Anti-Tampering: `.skip`/단언 약화/린트 억제 검출)가 미구현 | Gap             | `tasks.md` 8대 원자 필드 린터, `independent-evaluator` 역할·Anti-Tampering diff 검사기, `harness-manifest.json` 드리프트 검사기 도입   | `qa-engineer`            | 원자 Task 린터 및 Anti-Tampering 단위 테스트 PASS              |

- 근거 시점: 2027-01-01, 브랜치 `feat/windows-portability-and-policy-sync` (`7940313`).

##### Conflicts and Gaps

1. **`verify:fast` 단일 진입점 부재**: 현재 에이전트가 매 편집 후 여러 `npm run` 명령을 수동 조합해야 하므로 `npm run verify:fast`를 즉시 추가합니다.
2. **Anti-Tampering 및 독립 검수 자동화 부재**: `code-reviewer`·`qa-reviewer` 읽기 전용 역할은 있으나 diff 내 `.skip`/`only`/단언 약화/무승인 `oxlint-disable` 자동 검출기가 없습니다.
3. **7대 안전장치 중 5건 미완**: Prompt Cache Prefix Pinning(루트 `AGENTS.md` 정적 유지)과 Untrusted Input 경계(부분)는 충족되나, Anti-Tampering, Git Checkpoint Rollback, Loop Fingerprinting Dynamic Escalation, Tool Output Token Ceiling, `harness-manifest.json` Drift Check는 신규 구축 대상입니다.

#### Actions

##### Owners

- `devops-implementer`: `AI-58` (`npm run verify:fast` 즉시 구현).
- `agent-runtime-engineer`: `AI-35`, `AI-36`, `AI-45`, `AI-48`, `AI-50`.
- `qa-engineer`: `AI-40`, `AI-64`.
- `doc-governor`: `AI-37`, `AI-55`.

##### Acceptance Conditions

- `npm run verify:fast` 실행 성공 및 신규 가드·린터·평가 도구의 단위 테스트 100% PASS.

## 적용과 확인

### 적용 방법

`AI-58`(`npm run verify:fast`)은 본 저장소의 CI/QA 강화 PR에서 즉시 구현하고, `AI-35`/`AI-36`/`AI-40`/`AI-45`/`AI-64`는 후속 런타임 Spec·PR에서 Node 26 ESM 네이티브 구현체로 통합합니다.

### 확인 기준

```bash
npm run format:check
npm run lint
npm run typecheck
npm run test:unit
```

## 관계와 출처

### 관련 문서

- `requires`: [AUD-0001 묶음 안내](./README.md) — 감사 묶음 구조.
- `related`: [AI Agent 핵심 감사 (m0002)](./m0002-ai-agent-harness-core.md) — #1~#34 핵심 하네스 항목.
- `related`: [품질 정책](../../../00.workspace/04.quality/0002-quality.md) — 검증 계층과 증거 기준.

### 외부 근거

- [Anthropic — Building Effective Agents](https://www.anthropic.com/research/building-effective-agents) — 단순 조합, 도구 명확성, 평가 루프 설계 원칙.
- [OpenTelemetry GenAI Semantic Conventions](https://opentelemetry.io/docs/specs/semconv/gen-ai/) — 에이전트 추론·도구 호출 트레이싱 규약.
