---
title: "조회 자료 색인"
version: "2.3.0"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-23"
layer: "references"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 조회 자료 색인

## 문서 개요

### 목적과 독자

현재 소유자가 소비하는 지속적인 조회 자료를 안내합니다. 런타임 데이터, 검증기, 정책, 승인을 대신하지 않습니다.
사이트가 실제로 읽는 콘텐츠 계약과 설정은 `config/`가 소유합니다.

### 책임과 적용 범위

이 경로의 문서와 직접 자식을 안내합니다. 권한과 실행 상태는 연결된 정책과 Task가 소유합니다.

## 내용 계약

### 입력과 전제

이 폴더의 현재 파일과 아래 Owners에 연결한 소유 문서가 기준입니다. 따로 준비할 것은 없습니다.

### 본문과 규칙

#### Current Contents

##### Paths

Active Documents:

해당 문서가 없습니다.

Retired Documents:

| Artifact ID | Disposition          | Current Owner                          | Notes                                                                                         |
| :---------- | :------------------- | :------------------------------------- | :-------------------------------------------------------------------------------------------- |
| DATA-0001   | retired (2026-12-18) | `hy-business.web` (별도 비공개 저장소) | 사업 사이트 분리 완료 후 이 저장소에서 제거됨 (SPEC-0001 종료와 함께 git-history-only로 이관) |

##### Owners

이 폴더의 자료는 `reference/data-pack`과 `reference/data` 프로필을 따르는 비규범 조회 자료입니다.
기록된 자료는 캡처 당시의 바이트를 유지하며 이 폴더의 쓰기는 `doc-governor`가 맡습니다.

- [참조 템플릿](../../99.templates/02.templates/README.md)
- [문서 정책](../../00.workspace/03.process/0003-documentation.md)

## 적용과 확인

### 적용 방법

새 조회 자료는 현재 살아 있는 소비자가 있을 때만 Registry의 `reference/data-pack` 프로필과
[참조 템플릿](../../99.templates/02.templates/README.md)에서 시작합니다. 출처와 캡처 날짜를 적습니다.

- [참조 루트](../README.md)
- [연구](../01.research/README.md)
- [감사](../02.audits/README.md)

### 확인 기준

```bash
node scripts/validation/validate-document-profiles.mjs --check
node scripts/validation/validate-cross-links.mjs
```

## 관계와 출처

### 관련 문서

함께 읽을 문서는 위의 Owners와 적용 방법에서 연결합니다.

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
