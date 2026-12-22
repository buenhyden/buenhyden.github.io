---
title: "작업 시스템 구조 안내"
version: "2.0.1"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-22"
---

# 작업 시스템 구조 안내

## Responsibility

### Purpose

개발, 검증, 문서 권위, 에이전트 작업환경으로 이루어진 작업 시스템의 구조 설명과 지속적인 결정을 안내합니다.
사이트 구조는 [Stage 02](../../02.architecture/README.md)가 소유합니다.

### Excluded Responsibilities

이 경로의 문서와 직접 자식을 안내합니다. 구조 결정의 기준과 절차는
[구조 정책](../03.process/0005-architecture.md), 요구는 [Stage 01](../../01.requirements/README.md)이 소유합니다.

## Current Contents

### Paths

직접 자식과 관련 원본은 아래 탐색 링크에서 확인합니다.

| Path                                            | Purpose                                          |
| :---------------------------------------------- | :----------------------------------------------- |
| [01.descriptions/](./01.descriptions/README.md) | 작업 시스템 아키텍처 설명의 색인(현재 문서 없음) |
| [02.decisions/](./02.decisions/README.md)       | 작업 시스템 결정의 색인(현재 문서 없음)          |

### Owners

설명과 결정은 `WS-AD-####`, `WS-ADR-####` 프로필을 쓰며 사이트 구조([Stage 02](../../02.architecture/README.md)의
`PROD-AD-####`, `PROD-ADR-####`)와 별도 ID namespace를 가집니다.

- [워크스페이스 기준 안내](../README.md)

## Usage

### Entry Points

구조를 바꾸기 전에 [구조 정책](../03.process/0005-architecture.md)에서 결정 기준을 확인합니다.

- [아키텍처 설명](./01.descriptions/README.md)
- [아키텍처 결정](./02.decisions/README.md)

### Checks

`node scripts/validation/validate-document-profiles.mjs --check`와
`node scripts/validation/validate-document-index-parity.mjs`가 하위 폴더별 디렉터리 인자(`--adr-directory` 등)를 받아 형식, 식별자, 색인 정합성을 검사합니다.
