---
title: "업무 흐름 기준 안내"
version: "1.2.0"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2027-01-01"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 업무 흐름 기준 안내

## 문서 개요

### 목적과 독자

사이트 변경의 단계(요구에서 인수까지), 문서 작성과 수명주기, Git과 릴리스, 구조 결정의 공통 규칙을 안내합니다.

### 책임과 적용 범위

이 경로의 문서와 직접 자식을 안내합니다. 도구 호출 전 승인 출처 확인, 위임, 공급자별 권한 연결은
[에이전트 정책](../../../.agents/governance/README.md)이 소유하고 이 규칙을 참조합니다.

## 내용 계약

### 입력과 전제

이 폴더의 현재 파일과 아래 Owners에 연결한 소유 문서가 기준입니다. 따로 준비할 것은 없습니다.

### 본문과 규칙

#### Current Contents

##### Paths

Active Documents:

| Path                                                       | Purpose                                                                                                                                   |
| :--------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------- |
| [0001-sdlc.md](./0001-sdlc.md)                             | `WS-PRC-0001` — 사이트 변경과 재설계의 단계, Spec 패키지, Task — `audit-package-coherence.mjs`                                            |
| [0002-document-lifecycle.md](./0002-document-lifecycle.md) | `WS-PRC-0002` — 문서의 생성, 유지, 완료, 종료 — `audit-lifecycle-transitions.mjs`, `audit-metadata-revision.mjs`                          |
| [0003-documentation.md](./0003-documentation.md)           | `WS-PRC-0003` — 문서 소유권, 식별자, 언어, 링크 — `validate-document-profiles.mjs`, `validate-cross-links.mjs`                            |
| [0004-git.md](./0004-git.md)                               | `WS-PRC-0004` — 브랜치, 병렬 worktree, 로컬 커밋·PR·릴리스·발행 PR·secret 절차, Release Please — `commit-msg`·`pre-commit` Hook, `ci.yml` |
| [0005-architecture.md](./0005-architecture.md)             | `WS-PRC-0005` — 거버넌스 권위 사슬과 구조 결정 기준 — `validate-agent-imports.mjs`                                                        |

Retired Documents:

| Artifact ID | Disposition          | Current Owner                | Notes                                                                                                               |
| :---------- | :------------------- | :--------------------------- | :------------------------------------------------------------------------------------------------------------------ |
| WS-PRC-0006 | retired (2027-01-01) | [WS-PRC-0004](./0004-git.md) | 중복 Git 작업 Runbook 절차를 단일 한글 Git 거버넌스 정책(`WS-PRC-0004`)으로 통합하고 본문 제거 (`git-history-only`) |

##### Owners

각 정책 문서의 frontmatter `owner`가 내용을 소유합니다.

- [워크스페이스 기준 안내](../README.md)

## 적용과 확인

### 적용 방법

변경을 시작할 때 [SDLC](./0001-sdlc.md)에서 변경 유형과 필요한 기록을 고릅니다. 발행 PR은 SDLC 변경이 아닙니다.

- [SDLC](./0001-sdlc.md)

### 확인 기준

`node scripts/validation/validate-document-profiles.mjs --check`와
`node scripts/validation/validate-cross-links.mjs`가 정책 형식과 링크를 확인합니다.

## 관계와 출처

### 관련 문서

함께 읽을 문서는 위의 Owners와 적용 방법에서 연결합니다.

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
