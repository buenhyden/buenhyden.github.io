---
title: "워크스페이스 공통 영역 감사 (공통 #1~#3)"
version: "0.1.0"
type: "reference/audit"
status: "draft"
owner: "doc-governor"
updated: "2027-01-01"
artifact_id: "AUD-0001-m0001"
layer: "references"
scope:
  subject: "workspace"
  layer: "workspace"
---

# 워크스페이스 공통 영역 감사 (공통 #1~#3)

## 문서 개요

### 목적과 독자

워크스페이스 공통 영역 3개 항목(`docs/00.workspace/`와 `.agents/` 책임 분리, 문서 중복·상충 정비, `.workspace-tmp`/`.workspace-memory`/`.workspace-sessions` 3대 작업 폴더 분리)의 현황, 갭, 충돌, 조치 계획을 기록합니다. 독자는 운영자, `doc-governor`, `agent-runtime-engineer`입니다.

### 책임과 적용 범위

대상은 루트 설정(`.gitattributes`, `.gitignore`, `AGENTS.md`, `CLAUDE.md`), `docs/00.workspace/**`, `.agents/**`, `.claude/**`, `.codex/**` 및 로컬 작업 폴더(`.workspace/`, `.workspace-memory/`, `.workspace-sessions/`, `.workspace-tmp/`)입니다.

## 내용 계약

### 입력과 전제

- 기준 커밋: `dev` `a278608f89` 및 `feat/windows-portability-and-policy-sync` `7940313`.
- 검증 도구: `validate-document-profiles.mjs`, `validate-cross-links.mjs`, `validate-agent-imports.mjs`, `validate-repository-boundary.mjs`.

### 본문과 규칙

#### Subject

- **공통 #1**: `docs/00.workspace/`(사람 대상 정책·구조·결정·다이어그램 SSOT, 한글 기본)와 `.agents/`·`.claude/`·`.codex/`(AI 에이전트 실행 하네스 SSOT, 영어 기본)의 경계 명확성.
- **공통 #2**: 저장소 내 전체 문서·지침 간 중복·상충 여부와 Windows/Linux 줄바꿈·무시 규칙 정비.
- **공통 #3**: 레거시 `.workspace/` 단일 폴더를 `.workspace-tmp/`, `.workspace-memory/`, `.workspace-sessions/` 3대 폴더로 분리하고 작업 종료 시 임시 폴더 자체를 완전 삭제하는 체계.

#### Read Coverage

- 읽은 파일: `docs/00.workspace/README.md`, `docs/00.workspace/03.process/{0003-documentation.md,0004-git.md,0006-git-workflow.md,README.md}`, `.agents/README.md`, `.agents/config/shared-memory-contract.json`, `scripts/lib/runtime/{workspace-layout.mjs,workspace-identity.mjs}`, `.gitattributes`, `.gitignore`.
- 미관측 한계: 실운영 Windows/Linux 다중 세션 동시 잠금 경합은 정적 분석만 수행했으며 런타임 부하 시험은 수행하지 않았습니다.

#### Findings

##### Evidence

| Finding ID | Requirement                                                                                     | Evidence                                                                                                                                                                                                                                                  | Classification | Action                                                                                                                                                                                   | Owner                    | Acceptance                                                       |
| ---------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | ---------------------------------------------------------------- |
| COM-01     | 공통 #1 (`docs/00.workspace` vs `.agents` 분리)                                                 | `docs/00.workspace/README.md:57-66` 6계층 모델(W/P/R/A/I/T)과 `.agents/README.md:45-79` 닫힌 11개 구성원 구조가 역할을 분리함. 단, `docs/00.workspace/03.process`~`06.maintenance` 일부가 영문 본문을 유지하고 `.agents/README.md`·하위 README가 한글임   | Partial        | 사람 대상 `docs/00.workspace/` 정책은 한글 기본, AI 소비 표면(`.agents/**`, `.claude/`, `.codex/`)은 순수 영어로 일관 정렬(`document-language.mjs` 갱신)                                 | `doc-governor`           | `document-language.unit.test.ts` 및 `validate:docs` PASS         |
| COM-02     | 공통 #2 (중복·상충 및 `.gitattributes`/`.gitignore`)                                            | `0004-git.md`(`WS-PRC-0004`)와 `0006-git-workflow.md`(`WS-PRC-0006`)가 브랜치·PR·릴리스 규칙을 이중 보유함. `.gitattributes`(LF 강제)와 `.gitignore` 확장(`.worktrees/`, `coverage/`, `.workspace-tmp/`, `.workspace-sessions/`)은 본 브랜치에서 보강 중  | Conflict / Gap | `0006-git-workflow.md`의 고유 절차를 `0004-git.md`(한글)로 통합하고 `WS-PRC-0006`을 은퇴 목록으로 이관. 중복 링크 전수 교체                                                              | `doc-governor`           | `validate-cross-links.mjs`, `document-history.unit.test.ts` PASS |
| COM-03     | 공통 #3 (`.workspace-tmp`/`.workspace-memory`/`.workspace-sessions` 3대 분리 및 임시 폴더 삭제) | `.agents/config/shared-memory-contract.json:7-9`가 `.workspace-memory`와 `.workspace`를 정의하나 `.workspace-tmp/`와 `.workspace-sessions/` 물리 분리가 미구현. 현재 로컬 `.workspace/`에 과거 실행 산출물 수백 개와 `.ruff_cache/`, `debug.log`가 잔존함 | Gap            | `.gitignore`에 `.workspace-tmp/`, `.workspace-sessions/` 반영 완료. 공통 표준 확정 후 `workspace-layout.mjs`를 3대 폴더 계약으로 전환하고 작업 종료 훅에서 세션 임시 폴더 완전 삭제 강제 | `agent-runtime-engineer` | 3대 폴더 계약 테스트 PASS 및 종료 시 `.workspace-tmp/` 잔존 0건  |

- 근거 시점: 2027-01-01, 브랜치 `feat/windows-portability-and-policy-sync` (`7940313`).

##### Conflicts and Gaps

1. **언어 정책 충돌 해소 필요**: `scripts/lib/docs/document-language.mjs:8-9`가 `docs/00.workspace/03.process`~`06.maintenance`를 `"en"`으로 분류해 사람 대상 정책 한글화 기준과 상충합니다. 즉시 `"ko"`로 정렬합니다.
2. **이중 Git 정책 충돌**: `0004-git.md`(영문)와 `0006-git-workflow.md`(한글)가 중복 소유합니다. 단일 한글 `0004-git.md`로 통합하고 `WS-PRC-0006`을 `docs/00.workspace/03.process/README.md`의 `Retired Documents`에 등록합니다.
3. **세션·임시 공간 미분리**: 현재 `.workspace-memory/sessions.sqlite3`에 세션이 통합되어 있고 임시 스크립트가 `.workspace/`에 누적됩니다. `.workspace-tmp/`와 `.workspace-sessions/` 물리 분리 및 종료 시 임시 폴더 완전 삭제 규칙을 공통 코어 동기화 및 로컬 훅에 반영해야 합니다.

#### Actions

##### Owners

- `doc-governor`: `COM-01`, `COM-02` (언어 규칙 정렬, Git 정책 통합, `WS-PRC-0006` 은퇴).
- `agent-runtime-engineer`: `COM-03` (`.workspace-tmp`/`.workspace-memory`/`.workspace-sessions` 3대 분리 및 종료 클린업 훅).

##### Acceptance Conditions

- `npm run validate:docs`, `node scripts/validation/validate-cross-links.mjs`, `npm run test:unit` 전수 통과 및 운영자 PR 병합.

## 적용과 확인

### 적용 방법

`COM-01`·`COM-02`는 현재 `feat/windows-portability-and-policy-sync` 브랜치에서 즉시 완료하고, `COM-03`의 SQLite/세션 물리 분리는 공통 표준 브리프 확정 후 Node 26 ESM 어댑터로 이관합니다.

### 확인 기준

```bash
npm run validate:docs
node scripts/validation/validate-cross-links.mjs
npm run validate:boundary
```

## 관계와 출처

### 관련 문서

- `requires`: [AUD-0001 묶음 안내](./README.md) — 감사 묶음 구조.
- `related`: [문서 정책](../../../00.workspace/03.process/0003-documentation.md) — 문서 언어 및 소유권 기준.
- `related`: [Git 정책](../../../00.workspace/03.process/0004-git.md) — 통합 대상 Git 거버넌스.

### 외부 근거

- [Git attributes documentation](https://git-scm.com/docs/gitattributes) — 크로스 플랫폼 LF 줄바꿈 정규화 기준.
