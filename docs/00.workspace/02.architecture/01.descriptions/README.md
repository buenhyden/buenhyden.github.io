---
title: "작업 시스템 아키텍처 설명 색인"
version: "2.3.0"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-30"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 작업 시스템 아키텍처 설명 색인

## 문서 개요

### 목적과 독자

작업 시스템(개발, 검증, 문서 권위, 에이전트 작업환경)과 구현 완료된 `buenhyden.github.io` 정적 웹 애플리케이션의
지속적인 기준선 구조를 설명하는 문서를 찾는 곳입니다.
독자는 작업 시스템과 구현된 웹 기준선 구조를 확인하려는 사람과 `architect`, `architecture-reviewer`, `doc-governor` 역할입니다.

### 책임과 적용 범위

이 경로의 문서와 직접 자식을 안내합니다. 진행 중인 사이트 변경 설계와 요구사항 추적은
[Stage 02](../../../02.architecture/README.md)가 소유합니다.

## 내용 계약

### 입력과 전제

이 폴더의 현재 파일과 아래 Owners에 연결한 소유 문서가 기준입니다. 따로 준비할 것은 없습니다.

### 본문과 규칙

#### Current Contents

##### Paths

현재 이 폴더에는 활성 아키텍처 설명 문서 6편(`WS-AD-0001`~`0006`)이 있습니다.

Active Documents:

| Path                                                                                           | Purpose                                                                                                                         |
| :--------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------ |
| [0001-workspace-control-plane.md](0001-workspace-control-plane.md)                             | WS-AD-0001 — 작업 시스템 제어 평면과 저장소 구조 — active — 6계층 소유권, 이중 유입 레인, 루트 경계                             |
| [0002-agent-runtime-and-hooks.md](0002-agent-runtime-and-hooks.md)                             | WS-AD-0002 — 멀티 공급자 에이전트 런타임과 Hook 구조 — active — `.agents/` 원본, 3공급자 투영, 공용 훅                          |
| [0003-document-governance-and-registry.md](0003-document-governance-and-registry.md)           | WS-AD-0003 — 레지스트리 기반 문서 거버넌스 구조 — active — Stage 99 계약, 검증 파이프라인, 은퇴 모델                            |
| [0004-git-ci-and-release-delivery.md](0004-git-ci-and-release-delivery.md)                     | WS-AD-0004 — 축약 GitFlow·티어드 CI·릴리스 배포 구조 — active — Husky, 비중복 CI, Pages, Release Please                         |
| [0005-buenhyden-web-application.md](0005-buenhyden-web-application.md)                         | WS-AD-0005 — `buenhyden.github.io` 웹 앱·라우팅·디자인 시스템 구조 — active — App Router, KO/EN, `hy-ds-css`, UI 섬             |
| [0006-buenhyden-content-and-export-pipeline.md](0006-buenhyden-content-and-export-pipeline.md) | WS-AD-0006 — `buenhyden.github.io` 콘텐츠·미디어·SEO·정적 내보내기 파이프라인 — active — prebuild, 로더, postbuild, export 감사 |

Review Documents:

해당 문서가 없습니다.

##### Owners

설명은 Registry의 `governance/workspace-architecture-description` 프로필(`WS-AD-####`)을 따릅니다.
제품의 목적과 화면은 [PRODUCT](../../../../PRODUCT.md)와 [DESIGN](../../../../DESIGN.md)이 소유합니다.

- [문서 레지스트리](../../../99.templates/registry.json)

## 적용과 확인

### 적용 방법

문서를 추가하거나 상태를 바꾸면 이 색인의 표와 관련 링크를 함께 갱신합니다.

- [작업 시스템 구조](../README.md)
- [작업 시스템 아키텍처 결정](../02.decisions/README.md)

### 확인 기준

```bash
node scripts/validation/validate-document-index-parity.mjs --architecture-description-directory docs/00.workspace/02.architecture/01.descriptions
```

## 관계와 출처

### 관련 문서

함께 읽을 문서는 위의 Owners와 적용 방법에서 연결합니다.

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
