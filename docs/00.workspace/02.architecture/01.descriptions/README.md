---
title: "작업 시스템 아키텍처 설명 색인"
version: "2.0.0"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-15"
---

# 작업 시스템 아키텍처 설명 색인

## Responsibility

### Purpose

작업 시스템(개발, 검증, 문서 권위, 에이전트 작업환경)의 현재 구조를 설명하는 문서를 찾는 곳입니다.
독자는 작업 시스템 구조를 확인하려는 사람과 `architect`, `architecture-reviewer`, `doc-governor` 역할입니다.

### Excluded Responsibilities

이 경로의 문서와 직접 자식을 안내합니다. 사이트 구조는 [Stage 02](../../../02.architecture/README.md)가 소유합니다.

## Current Contents

### Paths

현재 이 폴더에는 설명 문서가 없습니다. 첫 문서는 `WS-AD-0001`로 시작합니다.

Active Documents:

해당 문서가 없습니다.

Review Documents:

해당 문서가 없습니다.

### Owners

설명은 Registry의 `governance/workspace-architecture-description` 프로필(`WS-AD-####`)을 따릅니다.
제품의 목적과 화면은 [PRODUCT](../../../../PRODUCT.md)와 [DESIGN](../../../../DESIGN.md)이 소유합니다.

- [문서 레지스트리](../../../99.templates/registry.json)

## Usage

### Entry Points

문서를 추가하거나 상태를 바꾸면 이 색인의 표와 관련 링크를 함께 갱신합니다.

- [작업 시스템 구조](../README.md)

### Checks

```bash
node scripts/validation/validate-document-index-parity.mjs --architecture-description-directory docs/00.workspace/02.architecture/01.descriptions
```
