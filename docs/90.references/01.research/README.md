---
title: "연구 참조 색인"
version: "2.0.0"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-15"
layer: "references"
---

# 연구 참조 색인

## Responsibility

### Purpose

사이트 기능과 재설계의 결정이 소비할 수 있는 외부 연구를 안내합니다. 연구는 비규범 증거이며
Stage 00, 01, 02, 03, 05 원본을 대신하지 않습니다.

### Excluded Responsibilities

이 경로의 문서와 직접 자식을 안내합니다. 패키지와 구성원 형식은 Registry의 `reference/research-pack`,
`reference/research`를 따르며, 증거, 해석, 한계, 현재 소유자 연결을 명시합니다.

## Current Contents

### Paths

현재 연구 패키지가 없습니다. 첫 패키지는 `RES-0001`입니다.

Active Documents:

해당 문서가 없습니다.

### Owners

패키지는 `reference/research-pack`, 패키지 안의 개별 연구는 `reference/research` 프로필을 따릅니다.
이 폴더의 쓰기는 `doc-governor`가 맡습니다.

- [문서 정책](../../00.workspace/03.process/0003-documentation.md)

## Usage

### Entry Points

새 연구는 출처, 관찰 날짜, 근거의 강도, 한계, 이 연구를 인용할 현재 소유자를 함께 적습니다.

- [참조 자료 안내](../README.md)

### Checks

Verification:

```bash
node scripts/validation/validate-document-profiles.mjs --check
```
