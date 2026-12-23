---
title: "프로젝트 범위 기준 안내"
version: "1.1.0"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-23"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 프로젝트 범위 기준 안내

## 문서 개요

### 목적과 독자

이 저장소가 공개 블로그를 만들고, 검토하고, 새로 디자인하고, 배포한다는 목적과 작업 루트, 발행 PR의 경계,
도메인 용어를 안내합니다.

### 책임과 적용 범위

이 경로의 문서와 직접 자식을 안내합니다. 제품 목적과 디자인은 [PRODUCT](../../../PRODUCT.md)와
[DESIGN](../../../DESIGN.md)이 소유합니다.

## 내용 계약

### 입력과 전제

이 폴더의 현재 파일과 아래 Owners에 연결한 소유 문서가 기준입니다. 따로 준비할 것은 없습니다.

### 본문과 규칙

#### Current Contents

##### Paths

Active Documents:

| Path                                                       | Purpose                                                                                                               |
| :--------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------- |
| [0001-workspace.md](./0001-workspace.md)                   | `WS-PRJ-0001` — 저장소 목적, 작업 루트, 사이트 변경과 발행 PR의 구분 — `validate-document-profiles.mjs`(CI)           |
| [0002-workspace-glossary.md](./0002-workspace-glossary.md) | `WS-PRJ-0002` — 사이트, 콘텐츠, 발행 PR, 콘텐츠 패키지, 공개 경계, 브랜치 용어 — `validate-document-profiles.mjs`(CI) |

##### Owners

각 정책 문서의 frontmatter `owner`가 내용을 소유합니다.

- [워크스페이스 기준 안내](../README.md)

## 적용과 확인

### 적용 방법

사이트, 콘텐츠, 배포 작업 전에 [워크스페이스 정책](./0001-workspace.md)을 읽습니다.

- [워크스페이스 정책](./0001-workspace.md)

### 확인 기준

`node scripts/validation/validate-document-profiles.mjs --check`가 형식을 확인합니다.

## 관계와 출처

### 관련 문서

함께 읽을 문서는 위의 Owners와 적용 방법에서 연결합니다.

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
