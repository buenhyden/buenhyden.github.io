---
title: "업무 흐름 기준 안내"
version: "1.0.1"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-22"
---

# 업무 흐름 기준 안내

## Responsibility

### Purpose

사이트 변경의 단계(요구에서 인수까지), 문서 작성과 수명주기, Git과 릴리스, 구조 결정의 공통 규칙을 안내합니다.

### Excluded Responsibilities

이 경로의 문서와 직접 자식을 안내합니다. 도구 호출 전 승인 출처 확인, 위임, 공급자별 권한 연결은
[에이전트 정책](../../../.agents/governance/README.md)이 소유하고 이 규칙을 참조합니다.

## Current Contents

### Paths

직접 자식과 관련 원본은 아래 탐색 링크에서 확인합니다.

Active Documents:

| Path                                                       | Purpose                                                                                                          |
| :--------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------- |
| [0001-sdlc.md](./0001-sdlc.md)                             | `WS-PRC-0001` — 사이트 변경과 재설계의 단계, Spec 패키지, Task — `audit-package-coherence.mjs`                   |
| [0002-document-lifecycle.md](./0002-document-lifecycle.md) | `WS-PRC-0002` — 문서의 생성, 유지, 완료, 종료 — `audit-lifecycle-transitions.mjs`, `audit-metadata-revision.mjs` |
| [0003-documentation.md](./0003-documentation.md)           | `WS-PRC-0003` — 문서 소유권, 식별자, 언어, 링크 — `validate-document-profiles.mjs`, `validate-cross-links.mjs`   |
| [0004-git.md](./0004-git.md)                               | `WS-PRC-0004` — 브랜치, PR, 병합, 호스트 러너, Release Please — `commit-msg` Hook, `ci.yml`                      |
| [0005-architecture.md](./0005-architecture.md)             | `WS-PRC-0005` — 거버넌스 권위 사슬과 구조 결정 기준 — `validate-agent-imports.mjs`                               |
| [0006-git-workflow.md](./0006-git-workflow.md)             | `WS-PRC-0006` — 로컬 커밋, PR, 발행 PR 확인, secret 설정 절차 — `commit-msg`·`pre-commit` Hook                   |

정책 문서는 규칙과 결정 권한을, `WS-PRC-0006`은 그 규칙 안에서 실행하는 절차를 소유합니다.

### Owners

각 정책 문서의 frontmatter `owner`가 내용을 소유합니다.

- [워크스페이스 기준 안내](../README.md)

## Usage

### Entry Points

How to Work in This Area:

변경을 시작할 때 [SDLC](./0001-sdlc.md)에서 변경 유형과 필요한 기록을 고릅니다. 발행 PR은 SDLC 변경이 아닙니다.

- [SDLC](./0001-sdlc.md)

### Checks

`node scripts/validation/validate-document-profiles.mjs --check`와
`node scripts/validation/validate-cross-links.mjs`가 정책 형식과 링크를 확인합니다.
