---
title: "조회 자료 색인"
version: "2.1.0"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-15"
layer: "references"
---

# 조회 자료 색인

## Responsibility

### Purpose

현재 소유자가 소비하는 지속적인 조회 자료를 안내합니다. 런타임 데이터, 검증기, 정책, 승인을 대신하지 않습니다.
사이트가 실제로 읽는 콘텐츠 계약과 설정은 `config/`가 소유합니다.

### Excluded Responsibilities

이 경로의 문서와 직접 자식을 안내합니다. 권한과 실행 상태는 연결된 정책과 Task가 소유합니다.

## Current Contents

### Paths

Active Documents:

| Path                                                                              | Purpose                                                                                   |
| :-------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------- |
| [0001-business-site-product-design/](0001-business-site-product-design/README.md) | 임시로 이 저장소에 있는 사업 사이트의 제품·디자인 규칙(DATA-0001). SPEC-0001이 인용합니다 |

### Owners

이 폴더의 자료는 `reference/data-pack`과 `reference/data` 프로필을 따르는 비규범 조회 자료입니다.
기록된 자료는 캡처 당시의 바이트를 유지하며 이 폴더의 쓰기는 `doc-governor`가 맡습니다.

- [참조 템플릿](../../99.templates/02.templates/README.md)
- [문서 정책](../../00.workspace/03.process/0003-documentation.md)

## Usage

### Entry Points

새 조회 자료는 현재 살아 있는 소비자가 있을 때만 Registry의 `reference/data-pack` 프로필과
[참조 템플릿](../../99.templates/02.templates/README.md)에서 시작합니다. 출처와 캡처 날짜를 적습니다.

- [참조 루트](../README.md)
- [연구](../01.research/README.md)
- [감사](../02.audits/README.md)

### Checks

```bash
node scripts/validation/validate-document-profiles.mjs --check
node scripts/validation/validate-cross-links.mjs
```
