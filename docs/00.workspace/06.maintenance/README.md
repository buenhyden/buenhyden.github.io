---
title: "작업 시스템 유지 안내"
version: "2.0.0"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-15"
---

# 작업 시스템 유지 안내

## Responsibility

### Purpose

의존성 갱신, 링크 점검, 생성물 갱신, 임시 작업 정리처럼 기능 작업 사이에 저장소를 건강하게 유지하는 방법을 안내합니다.

### Excluded Responsibilities

이 경로의 문서와 직접 자식을 안내합니다. 보존 의미는 [수명주기 정책](../03.process/0002-document-lifecycle.md),
보호 조건은 [승인 정책](../04.quality/0003-approval.md), 에이전트의 중단과 인계는
[에이전트 운영 정책](../../../.agents/governance/agent-operation.md)이 소유합니다.

## Current Contents

### Paths

Active Documents:

| Path                                         | Purpose                                                                                                                          |
| :------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------- |
| [0001-maintenance.md](./0001-maintenance.md) | `WS-MNT-0001` — 의존성 갱신, 링크 점검, `.workspace/` 정리 — `audit:deps`, `validate:internal-links`, `validate-cross-links.mjs` |

### Owners

정책 문서의 frontmatter `owner`가 내용을 소유합니다.

- [워크스페이스 기준 안내](../README.md)

## Usage

### Entry Points

의존성을 갱신하거나 링크를 점검하기 전에 [유지 정책](./0001-maintenance.md)을 읽습니다.

- [유지 정책](./0001-maintenance.md)

### Checks

`npm run audit:deps`, `npm run validate:internal-links`,
`node scripts/validation/validate-cross-links.mjs`가 유지 상태를 확인합니다.
