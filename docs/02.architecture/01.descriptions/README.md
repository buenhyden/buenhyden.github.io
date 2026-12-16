---
title: "아키텍처 설명 색인"
version: "2.1.0"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-16"
layer: "architecture"
---

# 아키텍처 설명 색인

## Responsibility

### Purpose

진행 중인 사이트 개발의 구조 설명(`PROD-AD-####`)을 찾는 색인입니다. 독자는 구조를 확인하려는 사람과
`architect`, `architecture-reviewer` 역할입니다.

### Excluded Responsibilities

이 경로의 문서와 직접 자식을 안내합니다. 지속적인 제품 의미는 [PRODUCT](../../../PRODUCT.md)와
[DESIGN](../../../DESIGN.md)이 소유합니다.

## Current Contents

### Paths

현재 이 폴더에는 설명 문서가 하나 있습니다. 번호는 원본 저장소에서 옮겨 올 때의 것을 그대로 씁니다.

Active Documents:

| Path                                                                     | Purpose                                                                              |
| :----------------------------------------------------------------------- | :----------------------------------------------------------------------------------- |
| [0006-editorial-notebook-product.md](0006-editorial-notebook-product.md) | PROD-AD-0006 — 편집 노트북 제품 — active — 정적 웹 제품의 경계, C4 뷰, REQ-0006 추적 |

Review Documents:

해당 문서가 없습니다.

### Owners

설명은 Registry의 `sdlc/product-architecture-description` 프로필을 따릅니다.

- [문서 레지스트리](../../99.templates/registry.json)
- [설명 템플릿](../../99.templates/02.templates/02.architecture/product-architecture-description.template.md)

## Usage

### Entry Points

연결된 현재 원본에서 작성·수정 절차와 필요한 입력을 확인합니다.

Working Rules:

문서를 추가하거나 상태를 바꾸면 이 색인의 표와 관련 링크를 함께 갱신합니다.

- [아키텍처 안내](../README.md)
- [결정 색인](../02.decisions/README.md)

### Checks

```bash
node scripts/validation/validate-document-index-parity.mjs --architecture-description-directory docs/02.architecture/01.descriptions
```
