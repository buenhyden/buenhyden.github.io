---
title: "연구 참조 색인"
version: "2.1.0"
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

# 연구 참조 색인

## 문서 개요

### 목적과 독자

사이트 기능과 재설계의 결정이 소비할 수 있는 외부 연구를 안내합니다. 연구는 비규범 증거이며
Stage 00, 01, 02, 03, 05 원본을 대신하지 않습니다.

### 책임과 적용 범위

이 경로의 문서와 직접 자식을 안내합니다. 패키지와 구성원 형식은 Registry의 `reference/research-pack`,
`reference/research`를 따르며, 증거, 해석, 한계, 현재 소유자 연결을 명시합니다.

## 내용 계약

### 입력과 전제

이 폴더의 현재 파일과 아래 Owners에 연결한 소유 문서가 기준입니다. 따로 준비할 것은 없습니다.

### 본문과 규칙

#### Current Contents

##### Paths

현재 연구 패키지가 없습니다. 첫 패키지는 `RES-0001`입니다.

Active Documents:

해당 문서가 없습니다.

##### Owners

패키지는 `reference/research-pack`, 패키지 안의 개별 연구는 `reference/research` 프로필을 따릅니다.
이 폴더의 쓰기는 `doc-governor`가 맡습니다.

- [문서 정책](../../00.workspace/03.process/0003-documentation.md)

## 적용과 확인

### 적용 방법

새 연구는 출처, 관찰 날짜, 근거의 강도, 한계, 이 연구를 인용할 현재 소유자를 함께 적습니다.

- [참조 자료 안내](../README.md)

### 확인 기준

```bash
node scripts/validation/validate-document-profiles.mjs --check
```

## 관계와 출처

### 관련 문서

함께 읽을 문서는 위의 Owners와 적용 방법에서 연결합니다.

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
