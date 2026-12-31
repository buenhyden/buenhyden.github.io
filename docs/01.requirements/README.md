---
title: "지속적인 요구사항"
version: "2.4.0"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-31"
layer: "requirements"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 지속적인 요구사항

## 문서 개요

### 목적과 독자

구현 방식에 종속되지 않는 사이트의 지속적인 요구사항을 찾는 Stage 01 진입점입니다.
Requirement Package는 문제, 목표, 이해관계자, 기능, 비기능, 외부 인터페이스, 제약, 수용 기준과 추적 관계를 함께 소유합니다.
독자는 사이트 요구를 확인하려는 사람과 요구사항을 작성·검토하는 `requirements-author`, `doc-governor`, `tech-reviewer` 역할입니다.

### 책임과 적용 범위

이 경로의 문서와 직접 자식을 안내합니다. 해결책 설계는 요구사항에 쓰지 않고 Stage 03의 `design.md`로 넘깁니다.
제품 목적과 디자인 체계는 [PRODUCT](../../PRODUCT.md)와 [DESIGN](../../DESIGN.md)이 소유합니다.

## 내용 계약

### 입력과 전제

이 폴더의 현재 파일과 아래 Owners에 연결한 소유 문서가 기준입니다. 따로 준비할 것은 없습니다.

### 본문과 규칙

#### Current Contents

##### Paths

현재 이 단계에는 Requirement Package가 하나 있습니다. 번호는 원본 저장소에서 옮겨 올 때의 것을 그대로 씁니다.

Active Documents:

| Path                                                           | Purpose                                                                                                                                             |
| :------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------- |
| [0006-full-blog-redesign-ia.md](0006-full-blog-redesign-ia.md) | REQ-0006 — Editorial Notebook 제품 요구사항 — approved — 리뉴얼된 단독 이중언어 정적 블로그의 주제·탐색·독자·프로필·SEO/AEO·테마·공개 경계 요구사항 |

Review Documents:

해당 문서가 없습니다.

##### Owners

Requirement Package는 `REQ-####`이며 내부 요구 ID는 `REQ-####-FR-####`, `REQ-####-NFR-####`, `REQ-####-IF-####` 형식입니다.

- [문서 정책](../00.workspace/03.process/0003-documentation.md)
- [수명주기 정책](../00.workspace/03.process/0002-document-lifecycle.md)
- [문서 레지스트리](../99.templates/registry.json)
- [요구사항 템플릿](../99.templates/02.templates/01.requirements/requirement-package.template.md)

## 적용과 확인

### 적용 방법

문서 형식, 필수 섹션, 파일명, ID는 [Registry](../99.templates/registry.json)의 `sdlc/requirement`에서 확인합니다.
요구를 추가하거나 바꾸면 이 목록과 영향을 받는 링크를 함께 갱신합니다.

```bash
node scripts/validation/validate-document-index-parity.mjs --requirement-directory docs/01.requirements
node scripts/validation/validate-document-profiles.mjs --check
```

- [구조와 결정](../00.workspace/02.architecture/README.md)
- [명세](../03.specs/README.md)

### 확인 기준

`sdlc/requirement` 프로필은 `draft`에서 `in-review`를 거쳐 `approved`가 되고 `superseded`나 `retired`로 끝납니다.
승인은 운영자의 지시가 있을 때만 합니다. 종료된 요구는 [수명주기 정책](../00.workspace/03.process/0002-document-lifecycle.md)에 따라 이 README의 종료 목록에 남깁니다.

## 관계와 출처

### 관련 문서

함께 읽을 문서는 위의 Owners와 적용 방법에서 연결합니다.

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
