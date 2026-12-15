---
title: "개발 환경 기준 안내"
version: "2.0.0"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-15"
---

# 개발 환경 기준 안내

## Responsibility

### Purpose

개발 환경의 준비, Node와 도구 판본의 출처, GitHub 호스트 러너와 비밀값 경계, 변경 승인 기준을 안내합니다.

### Excluded Responsibilities

이 경로의 문서와 직접 자식을 안내합니다. 실제 값은 `.nvmrc`, 루트 `package.json`과 lockfile,
실행 명령은 `scripts/`가 소유합니다. 검증 절차는 [WS-QUA-0001](../04.quality/0001-validation.md)이 소유합니다.

## Current Contents

### Paths

Active Documents:

| Path                                                         | Purpose                                                                                         |
| :----------------------------------------------------------- | :---------------------------------------------------------------------------------------------- |
| [0002-environment-charter.md](./0002-environment-charter.md) | `WS-ENV-0002` — active — 툴체인 기준, 호스트 러너, 비밀값 경계 — `.nvmrc`, `test:workflows`(CI) |

### Owners

정책 문서의 frontmatter `owner`가 내용을 소유합니다. 실제 판본은 위 판본 파일이, 공급자 권한과 Hook 문법은
`.claude/`, `.codex/`, `.agents/hooks.json` 설정이 소유합니다.

- [워크스페이스 기준 안내](../README.md)

## Usage

### Entry Points

런타임이나 도구 판본을 바꾸기 전에 [실행 환경 정책](./0002-environment-charter.md)을 읽습니다.

- [실행 환경 정책](./0002-environment-charter.md)

### Checks

`node --version`을 `.nvmrc`와 비교하고, workflow를 바꾸면 `npm run test:workflows`를 실행합니다.
