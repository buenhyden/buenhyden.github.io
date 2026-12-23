---
title: "아키텍처 결정 색인"
version: "2.3.0"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-23"
layer: "architecture"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 아키텍처 결정 색인

## 문서 개요

### 목적과 독자

진행 중인 사이트 개발에서 대안 비교가 필요한 선택(`PROD-ADR-####`)을 찾는 색인입니다. 독자는 설계 근거를
확인하려는 사람과 `architect`, `architecture-reviewer` 역할입니다.

### 책임과 적용 범위

이 경로의 문서와 직접 자식을 안내합니다. 작업 시스템의 결정은
[워크스페이스 결정](../../00.workspace/02.architecture/02.decisions/README.md)이 소유합니다.

## 내용 계약

### 입력과 전제

이 폴더의 현재 파일과 아래 Owners에 연결한 소유 문서가 기준입니다. 따로 준비할 것은 없습니다.

### 본문과 규칙

#### Current Contents

##### Paths

현재 이 폴더에는 활성 결정 문서가 세 개 있습니다. 사업 사이트·API 분리로 종료된 결정은 아래 `Retired Documents`에 기록합니다.

Active Documents:

| Path                                                                                               | Purpose                                              |
| :------------------------------------------------------------------------------------------------- | :--------------------------------------------------- |
| [0006-coding-test-surface-retirement.md](0006-coding-test-surface-retirement.md)                   | PROD-ADR-0006 — 코딩 테스트 영역 종료 — accepted     |
| [0067-rebuild-release-provenance-verification.md](0067-rebuild-release-provenance-verification.md) | PROD-ADR-0067 — 재빌드 릴리스 출처 검증 — accepted   |
| [0081-current-site-identity-and-rendering.md](0081-current-site-identity-and-rendering.md)         | PROD-ADR-0081 — 현재 SITE 식별자와 렌더링 — accepted |

Review Documents:

해당 문서가 없습니다.

Completed Documents:

완료된 결정은 없습니다.

Retired Documents:

| Artifact ID   | Disposition          | Current Owner                          | Notes                                                                                                                                     |
| :------------ | :------------------- | :------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------- |
| PROD-ADR-0102 | retired (2026-12-18) | `hy-business.web` (별도 비공개 저장소) | 선택형 반응 API(`api/`)를 `hy-business.web`으로 분리 이관함에 따라 이 저장소에서 종료됨 (`git-history-only`)                              |
| PROD-ADR-0103 | retired (2026-12-18) | `hy-business.web` (별도 비공개 저장소) | 사업 사이트(`business-content/`, `config/business/`)를 `hy-business.web`으로 분리 이관함에 따라 이 저장소에서 종료됨 (`git-history-only`) |

##### Owners

결정은 Registry의 `sdlc/product-architecture-decision` 프로필을 따르며 `proposed`로 시작해 `accepted`나 `rejected`가 됩니다.

- [문서 레지스트리](../../99.templates/registry.json)
- [결정 템플릿](../../99.templates/02.templates/02.architecture/product-architecture-decision.template.md)

## 적용과 확인

### 적용 방법

연결된 현재 원본에서 작성·수정 절차와 필요한 입력을 확인합니다.

Working Rules:

결정 기준은 [구조 정책](../../00.workspace/03.process/0005-architecture.md), 대체와 종료는
[수명주기 정책](../../00.workspace/03.process/0002-document-lifecycle.md)이 소유합니다.

- [아키텍처 안내](../README.md)
- [설명 색인](../01.descriptions/README.md)

### 확인 기준

```bash
node scripts/validation/validate-document-index-parity.mjs --adr-directory docs/02.architecture/02.decisions
```

## 관계와 출처

### 관련 문서

함께 읽을 문서는 위의 Owners와 적용 방법에서 연결합니다.

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
