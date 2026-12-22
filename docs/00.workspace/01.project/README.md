---
title: "프로젝트 범위 기준 안내"
version: "1.0.1"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-22"
---

# 프로젝트 범위 기준 안내

## Responsibility

### Purpose

이 저장소가 공개 블로그를 만들고, 검토하고, 새로 디자인하고, 배포한다는 목적과 작업 루트, 발행 PR의 경계,
도메인 용어를 안내합니다.

### Excluded Responsibilities

이 경로의 문서와 직접 자식을 안내합니다. 제품 목적과 디자인은 [PRODUCT](../../../PRODUCT.md)와
[DESIGN](../../../DESIGN.md)이 소유합니다.

## Current Contents

### Paths

직접 자식과 관련 원본은 아래 탐색 링크에서 확인합니다.

Active Documents:

| Path                                                       | Purpose                                                                                                               |
| :--------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------- |
| [0001-workspace.md](./0001-workspace.md)                   | `WS-PRJ-0001` — 저장소 목적, 작업 루트, 사이트 변경과 발행 PR의 구분 — `validate-document-profiles.mjs`(CI)           |
| [0002-workspace-glossary.md](./0002-workspace-glossary.md) | `WS-PRJ-0002` — 사이트, 콘텐츠, 발행 PR, 콘텐츠 패키지, 공개 경계, 브랜치 용어 — `validate-document-profiles.mjs`(CI) |

### Owners

각 정책 문서의 frontmatter `owner`가 내용을 소유합니다.

- [워크스페이스 기준 안내](../README.md)

## Usage

### Entry Points

How to Work in This Area:

사이트, 콘텐츠, 배포 작업 전에 [워크스페이스 정책](./0001-workspace.md)을 읽습니다.

- [워크스페이스 정책](./0001-workspace.md)

### Checks

`node scripts/validation/validate-document-profiles.mjs --check`가 형식을 확인합니다.
