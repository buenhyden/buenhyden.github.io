---
title: "감사 참조 색인"
version: "2.3.0"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2027-01-01"
layer: "references"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 감사 참조 색인

## 문서 개요

### 목적과 독자

요구사항, 설계, 명세, 운영 문서가 인용하는 특정 시점의 감사 증거(예: 접근성, 성능, 공개 경계 감사)를 안내합니다.

### 책임과 적용 범위

감사 패키지와 구성원은 Registry의 `reference/audit-pack`, `reference/audit` 프로필에서 확인합니다.
감사는 증거이며 현재 정책, Task 상태, 승인 권한이 아닙니다. 소비자가 없어진 감사의 종료는
[수명주기 정책](../../00.workspace/03.process/0002-document-lifecycle.md)에서 확인합니다.

## 내용 계약

### 입력과 전제

이 폴더의 현재 파일과 아래 Owners에 연결한 소유 문서가 기준입니다. 따로 준비할 것은 없습니다.

### 본문과 규칙

#### Current Contents

##### Paths

Active Documents:

| Path                                                                                | Purpose                                                                                             |
| :---------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------- |
| [0001-workspace-harness-full-audit/](./0001-workspace-harness-full-audit/README.md) | `AUD-0001` — draft — 워크스페이스 거버넌스·AI 하네스·CI/CD·QA·SDLC·정책·문서화 124개 항목 전수 감사 |

##### Owners

패키지는 `reference/audit-pack`, 패키지 안의 개별 감사는 `reference/audit` 프로필을 따르는 비규범 증거입니다.
기록된 감사 출력은 캡처 당시의 바이트를 유지합니다.

- [참조 템플릿](../../99.templates/02.templates/README.md)
- [문서 정책](../../00.workspace/03.process/0003-documentation.md)

## 적용과 확인

### 적용 방법

새 감사 패키지는 Registry의 `reference/audit-pack` 프로필과 [참조 템플릿](../../99.templates/02.templates/README.md)에서
시작하며 이 폴더의 쓰기는 `doc-governor`가 맡습니다. 관측 범위와 시점, 출처, 확인하지 않은 사항을 기록합니다.

- [참조 루트](../README.md)
- [연구](../01.research/README.md)
- [조회 자료](../03.data/README.md)

### 확인 기준

패키지 프로필의 상태는 `draft`, `in-review`, `published`, `superseded`입니다.

```bash
node scripts/validation/validate-document-profiles.mjs --check
node scripts/validation/validate-cross-links.mjs
```

## 관계와 출처

### 관련 문서

함께 읽을 문서는 위의 Owners와 적용 방법에서 연결합니다.

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
