---
title: "멀티 공급자 에이전트 런타임 및 Hook 아키텍처"
version: "1.1.2"
type: "governance/workspace-architecture-description"
status: "active"
owner: "architect"
updated: "2027-01-02"
artifact_id: "WS-AD-0002"
layer: "architecture"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator approval for workspace architecture baseline in PR #324 (2026-12-30)"
---

# 멀티 공급자 에이전트 런타임 및 Hook 아키텍처

## 문서 개요

### 목적과 독자

이 기술서는 저장소의 멀티 공급자 에이전트 런타임 아키텍처(닫힌 `.agents/` 권한 루트, Claude·Codex·Antigravity용 생성 공급자 투영, 공유 네이티브 Hook 런타임, 모델·권한 경계)를 정의합니다. 공급자 어댑터, 훅, Role, Skill을 수정하는 유지보수자, `agent-runtime-engineer`, `architect`, 리뷰어를 대상으로 합니다.

### 책임과 적용 범위

이 문서는 `A`(Actor/Runtime) 계층과 `scripts/ops/`, `scripts/lib/runtime/`의 공유 훅 스크립트 구조 관점을 소유합니다. 규범적 하네스 규칙은 [에이전트 하네스 및 자동화 정책](../../../../.agents/governance/harness.md)에, 쓰기 범위는 [범위 정책](../../../../.agents/governance/scopes.md)에, 네이티브 공급자 유의 사항은 [`.claude/provider.md`](../../../../.claude/provider.md)와 [`.codex/provider.md`](../../../../.codex/provider.md)에 유지합니다.

## 내용 계약

### 입력과 전제

- 단방향 권한 사슬과 공급자 편입 규칙은 [에이전트 거버넌스 아키텍처 정책](../../03.process/0005-architecture.md)에 있습니다.
- 실행 가능한 공급자 바인딩은 [`hook-capability-registry.json`](../../../../.agents/governance/hook-capability-registry.json), [`model-routing-registry.json`](../../../../.agents/roles/model-routing-registry.json), [`interaction-policy.json`](../../../../.agents/governance/interaction-policy.json)에 있습니다.

### 본문과 규칙

#### 이해관계자와 관심사

| 이해관계자               | 주요 관심사                                                               | 런타임 표면                                                                |
| :----------------------- | :------------------------------------------------------------------------ | :------------------------------------------------------------------------- |
| 저장소 운영자            | 공급자 전반의 일관된 안전 차단, 미승인 원격·시크릿 작업 0건               | 공유 훅 코어, 승인 정책, 공급자 설정                                       |
| `agent-runtime-engineer` | 정본 Role·Skill과 공급자 투영 간 드리프트 0건, 유계 타임아웃              | `scripts/setup/materialize-*.mjs`, `validate-agent-imports.mjs`, 훅 런타임 |
| 세션 에이전트            | 결정론적 진입 라우팅, 명확한 쓰기 범위, 정확한 작업 루트 `AGENTS.md` 탐색 | 루트 `AGENTS.md`, `.agents/README.md`, `session-context` 및 `pre-edit` 훅  |
| 리뷰어 및 감사자         | 정적 설정 일치(parity)와 라이브 네이티브 런타임 실행 증거의 명확한 구분   | `runtime-coverage.md`, Task 런타임 영수증                                  |

#### 제어 평면 및 시스템 경계

거버넌스는 정본 워크스페이스 정책과 레지스트리에서 생성형 공급자 출력으로 오직 단방향으로 흐릅니다.

핵심 경계:

- **닫힌 공통 루트**: `.agents/`는 정확히 11개의 실제 구성원(`README.md`, `governance`, `roles`, `skills`, `knowledge`, `prompts`, `evaluations`, `hooks.json`, `agents`, `rules`, `config`)만 허용하며 심볼릭 링크를 금지합니다. `validate-agent-imports.mjs`가 누락되거나 추가된 구성원을 `SHARED_AUTHORITY_LAYOUT`으로 차단합니다.
- **지원 공급자 집합**: Claude, Codex, Antigravity 세 곳만 지원합니다. Gemini CLI는 지원하지 않으며, 새 공급자를 추가하려면 ADR, 공급자 계약, 레지스트리 등록, 검증기 커버리지, 운영자 승인이 모두 필요합니다.
- **프로젝트 MCP 바인딩 부재**: 이 저장소는 `.mcp.json`을 두지 않고 `.codex/config.toml`에 `mcp_servers`를 선언하지 않습니다. 세션에서 보이는 MCP 서버는 모두 운영자 개인 설정에 속합니다.

#### 구성 요소와 인터페이스

| 구성 요소                                                        | 책임                                                                                 | 입력 / 출력 인터페이스                                           |
| :--------------------------------------------------------------- | :----------------------------------------------------------------------------------- | :--------------------------------------------------------------- |
| `.agents/{governance,roles,skills,knowledge,prompts,config}/`    | 정본 정책, Role 계약, Skill, 용어집, 프롬프트 계약, 런타임 레지스트리                | 작성 Markdown 및 JSON; 세션과 생성기가 소비                      |
| `scripts/setup/materialize-agent-provider-adapters.mjs`          | 레지스트리로부터 `.claude/`, `.codex/`, `.agents/hooks.json`, `.agents/agents/` 생성 | CLI `--provider <claude\|codex\|antigravity>` 및 `--check` 모드  |
| `scripts/setup/materialize-skill-provider-links.mjs`             | 정본 `.agents/skills/*`의 무심볼릭 렌더링 정규 파일 미러(`.claude/skills/*`) 유지    | CLI `--check` / `--write` 패리티 동기화                          |
| `scripts/ops/agent-hook-runtime.mjs` + `scripts/lib/runtime/`    | 공유 훅 엔진: 셸 호출 차단, 편집 전 쓰기 권한 검사, 세션 컨텍스트, 세션 캡처         | JSON 훅 stdin(`<= HOOK_INPUT_MAX_BYTES`, 1 MiB) → 훅 판정 JSON   |
| `scripts/ops/antigravity-hook.mjs`                               | 0이 아닌 종료·타임아웃 실패를 명시적 거부 페이로드로 변환하는 Antigravity 전송 계층  | `.agents/`에서 `node ../scripts/ops/antigravity-hook.mjs`로 호출 |
| `scripts/ops/{admit-brief,session-capture,workspace-memory}.mjs` | 브리프 접수, 세션 캡처, 비권한 작업공간 메모리를 다루는 수동·훅 보조 스크립트        | 운영자 또는 관찰 훅이 호출; 승인 부여 불가                       |
| `scripts/validation/validate-agent-imports.mjs`                  | 레이아웃, 공급자 패리티, 타임아웃 정합성, 중첩 `AGENTS.md`/`CLAUDE.md` 심 검증       | 결정론적 exit 0 / non-zero 정적 게이트                           |

`hook-capability-registry.json`의 기능별 전달 계약:

- `decision_sync` (`blocking`): 도구 실행 전에 동기 대기하며, 보호된 셸 구문(시크릿 경로, 원격 스크립트 파이프 실행, Git 설정 우회, `main`/`dev` 푸시, 파괴적 작업 폐기, `gh pr merge --admin`)과 읽기 전용 Role의 무단 쓰기를 차단합니다.
- `context_sync`: 동기 대기하며 세션 라우팅이나 해당 작업 루트의 `AGENTS.md` 사슬(`WRITE_ALLOWED` 안내 문맥)을 주입합니다.
- `observation_async`: 백그라운드 캡처 전용으로 등록되며 턴을 차단하거나 재시작하지 않습니다.

생성된 공급자 파일은 수동 편집하지 않습니다. 모든 변경은 공통 원본에서 시작해 생성기를 거쳐 각 공급자에 반영됩니다. 세 공급자의 훅은 하나의 런타임으로 모이며 `validate-agent-imports.mjs`가 생성물과 원본을 대조합니다.

<!-- DIAGRAM:START id="agent-provider-projections" type="architecture"
mermaid:
flowchart TB
  source["Shared source<br/>.agents/, registries"] ==> generators["Generators<br/>scripts/setup/"]
  generators ==> claude["Claude files<br/>.claude/"]
  generators ==> codex["Codex files<br/>.codex/"]
  generators ==> antigravity["Antigravity files<br/>hooks.json, agents/"]
  antigravity ==> transport["Antigravity transport<br/>antigravity-hook.mjs"]
  claude ==> runtime["Hook runtime<br/>agent-hook-runtime.mjs"]
  codex ==> runtime
  transport ==> runtime
-->

![Generators turn the shared source into the files of Claude, Codex and Antigravity; the hooks of all three reach one hook runtime, those of Antigravity through their own transport](../03.diagrams/agent-provider-projections.svg)

<!-- DIAGRAM:END -->

다이어그램 검토 메모: `.agents/README.md`, `.agents/governance/harness.md`, `.agents/governance/runtime-coverage.md`, `scripts/setup/materialize-agent-provider-adapters.mjs`와 대조 확인했습니다.

#### 실행·수명주기 관점

1. **세션 시작(Session startup)**: 공급자가 루트 진입점(`AGENTS.md` / `CLAUDE.md` / `.agents/`)을 로드하고 `session-context` 훅을 실행해 라우터, 선택된 Skill, Role, 작업 루트 `AGENTS.md`를 읽도록 안내합니다.
2. **도구 실행 전 가로채기(Pre-tool interception)**: 차단 훅이 실행 전에 셸 명령과 편집 대상을 검증합니다. 하위 어댑터는 `native_timeout_s`보다 엄격히 짧은 `ADAPTER_TRANSPORT_TIMEOUT_MS` 시점에 멈춘 작업을 중단합니다.
3. **서브에이전트 위임(Subagent delegation)**: 하위 Role은 숨은 승인을 상속받지 않으며, 읽기 전용 리뷰 Role은 쓰기 도구 없이 실행됩니다(Codex는 읽기 전용 부모 세션, Role 식별자가 없는 Antigravity는 읽기 전용 투영으로 제한).
4. **어댑터 유지보수(Adapter maintenance)**: Role, Skill, 모델 클래스, 훅 기능이 바뀔 때마다 정본 원본을 수정하고 생성기로 투영을 재생성한 뒤 `validate-agent-imports.mjs`와 집중 런타임 테스트를 통과시킵니다.

#### 품질 속성 및 제약

- **공급자 비대칭성 투명화**: Antigravity는 `PermissionRequest` 이벤트·프롬프트 이벤트·도구 훅 Role 식별자가 없고 에이전트 `model` 필드가 티어(`inherit`/`flash`/`pro`)만 수용합니다. Codex 서브에이전트는 부모 권한을 상속하며, Claude는 읽기 시점에만 중첩 `CLAUDE.md`를 지연 로드합니다. 훅이 작업 루트 발견 공백을 보완하되, 미검증 네이티브 동작은 정적 패리티와 명시적으로 구분합니다.
- **어댑터 한계 내 Fail-closed 전송**: 차단 어댑터는 내부 자식 타임아웃이나 1 MiB 초과 stdin을 명시적 거부(deny)로 변환합니다. `native_timeout_s`를 초과하면 Claude는 `onFailure: "block"`을 설정하며, Codex와 Antigravity는 네이티브 타임아웃 결과를 각 공급자가 처리합니다.
- **무제한 자율 재시작 루프 금지**: `Stop` 훅은 턴을 관찰·기록할 뿐 무제한 재실행을 유발하지 않으며, 소유 Task와 운영자가 외부 루프 경계로 남습니다.
- **유료 API 비의존**: 저장소 자동화 스크립트는 유료 모델 SDK를 호출하지 않으며, 계정 사용량은 "비용 0"이 아니라 "미측정(not measured)"으로 보고합니다.

## 적용과 확인

### 적용 방법

Role, Skill, 훅 기능, 타임아웃, 또는 공급자 통합을 추가·변경하기 전에 이 아키텍처를 확인하고, [에이전트 하네스 및 자동화 정책](../../../../.agents/governance/harness.md#change-workflow)의 변경 절차를 따릅니다.

### 확인 기준

```bash
node scripts/validation/validate-agent-imports.mjs
node scripts/setup/materialize-agent-provider-adapters.mjs --provider claude --check
node scripts/setup/materialize-agent-provider-adapters.mjs --provider codex --check
node scripts/setup/materialize-agent-provider-adapters.mjs --provider antigravity --check
node scripts/setup/materialize-skill-provider-links.mjs --check
```

정적 검사는 저장소 설정 패리티를 검증하며, 네이티브 공급자 발견·호출·훅 강제는 [런타임 커버리지 매트릭스](../../../../.agents/governance/runtime-coverage.md)에 따라 별도의 라이브 Task 영수증이 필요합니다.

## 관계와 출처

### 관련 문서

- `requires`: [에이전트 거버넌스 아키텍처 정책](../../03.process/0005-architecture.md) — 권한 사슬과 지원 공급자 집합 소유.
- `requires`: [에이전트 하네스 및 자동화 정책](../../../../.agents/governance/harness.md) — 하네스 수명주기, 셸 호출 차단, 루프·비용 경계 소유.
- `requires`: [런타임 진입 심 계약](../../../../.agents/governance/runtime-entry.md) — 루트 및 작업 루트 로딩 심 소유.
- `requires`: [런타임 커버리지 매트릭스](../../../../.agents/governance/runtime-coverage.md) — 공급자별 기능과 증거 구분 소유.
- `designs`: [생성형 네이티브 투영 기반 공급자 중립 에이전트 권한 결정](../02.decisions/0001-provider-neutral-agent-authority.md) — `.agents/` 기반 투영 생성 근거 기록.
- `related`: [환경 정책](../../05.environment/0002-environment-charter.md) — 공급자 샌드박스 및 권한 경계 명시.
- `related`: [워크스페이스 제어 평면 및 저장소 토폴로지 아키텍처](0001-workspace-control-plane.md) — 6계층 모델 내 `A` 계층 위치.

### 외부 근거

- [Antigravity Subagents Documentation](https://antigravity.google/docs/subagents) — Antigravity 네이티브 서브에이전트 티어 필드 사양 참고(실행 권한 부여 아님).
