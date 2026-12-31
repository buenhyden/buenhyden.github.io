---
title: "작업 시스템 아키텍처 결정 색인"
version: "1.7.0"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-31"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 작업 시스템 아키텍처 결정 색인

## 문서 개요

### 목적과 독자

개발, 검증, 문서 권위, 에이전트 작업환경의 지속적인 선택을 찾는 ADR 진입점입니다. 맥락, 선택, 대안, 근거,
영향은 개별 결정 본문이 소유합니다. 독자는 설계 근거를 확인하려는 사람과 ADR을 작성·검토하는 `architect`,
`architecture-reviewer`, `doc-governor` 역할입니다.

### 책임과 적용 범위

현재 구조는 아키텍처 설명, 변경별 구현 상세는 Spec이 소유합니다. 문서 형식과 식별자는 Registry, 승인,
대체, 종료는 [수명주기 정책](../../03.process/0002-document-lifecycle.md)에서 확인합니다.

## 내용 계약

### 입력과 전제

이 폴더의 현재 파일과 아래 Owners에 연결한 소유 문서가 기준입니다. 따로 준비할 것은 없습니다.

### 본문과 규칙

#### Current Contents

##### Paths

현재 이 폴더에는 유효한 결정 5편(`WS-ADR-0001`~`0005`)이 있습니다.

Active Documents:

| Path                                                                                                         | Purpose                                                                                                       |
| :----------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------ |
| [0001-provider-neutral-agent-authority.md](0001-provider-neutral-agent-authority.md)                         | WS-ADR-0001 — 공급자 중립 에이전트 권위와 생성 투영 — active — `.agents/` 단일 원본과 3공급자 투영 분리       |
| [0002-registry-enforced-governance-without-archive.md](0002-registry-enforced-governance-without-archive.md) | WS-ADR-0002 — 아카이브 단계 없는 레지스트리 단일 형식 거버넌스 — active — Stage 99 단일 형식과 Git 이력 보존  |
| [0003-dual-lane-intake-and-tiered-ci.md](0003-dual-lane-intake-and-tiered-ci.md)                             | WS-ADR-0003 — 이중 변경 레인과 비중복 티어드 CI — active — 사이트/발행 PR 경로 분리와 단계별 단일 책임 게이트 |
| [0004-deployment-from-the-approved-commit.md](0004-deployment-from-the-approved-commit.md)                   | WS-ADR-0004 — 승인된 커밋에서 다시 빌드하는 배포 — active — 이전 결과물을 배포하지 않는 까닭                  |
| [0005-entry-and-retired-addresses.md](0005-entry-and-retired-addresses.md)                                   | WS-ADR-0005 — 글 주소와 없어진 주소 — active — 주제를 주소에 넣지 않고 없어진 주소는 404로 두는 까닭          |

Review Documents:

| Path                                                                     | Purpose                                                                                                |
| :----------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------- |
| [0006-design-in-the-spec-package.md](0006-design-in-the-spec-package.md) | WS-ADR-0006 — 설계를 Spec 묶음에 둔다 — draft — 단계 02를 없애고 설계를 묶음의 `design.md`에 두는 까닭 |

Retired Documents:

종료된 결정은 없습니다.

##### Owners

어느 결정을 이곳에 두고 어느 결정을 [기준선 설명](../01.descriptions/README.md)의 한 줄로 둘지는
[수명주기 정책](../../03.process/0002-document-lifecycle.md#architecture-promotion)이 정합니다. 아직 구현하지 않은 결정은
그것을 만드는 [변경 묶음](../../../03.specs/README.md)의 `design.md`에 둡니다. 이곳의 결정은 Registry의 `governance/workspace-architecture-decision` 프로필(`WS-ADR-####`, 허용 상태:
`draft`, `in-review`, `active`, `deprecated`, `superseded`, `retired`)을 따릅니다.

- [문서 레지스트리](../../../99.templates/registry.json)
- [작업 시스템 결정 템플릿](../../../99.templates/02.templates/00.workspace/ws-architecture-decision.template.md)

## 적용과 확인

### 적용 방법

[Registry](../../../99.templates/registry.json)와 템플릿에서 문서 모양, 경로, 식별자, 상태를 확인합니다.
결정 기준은 [구조 정책](../../03.process/0005-architecture.md)이 소유합니다. 상태나 경로가 바뀌면 이 색인의
표와 관련 링크를 함께 갱신합니다.

```bash
node scripts/validation/validate-document-index-parity.mjs --adr-directory docs/00.workspace/02.architecture/02.decisions
node scripts/validation/validate-cross-links.mjs
```

- [작업 시스템 구조](../README.md)
- [작업 시스템 아키텍처 설명](../01.descriptions/README.md)

### 확인 기준

수락, 대체, 종료 절차는 [수명주기 정책](../../03.process/0002-document-lifecycle.md)이 소유합니다.

## 관계와 출처

### 관련 문서

함께 읽을 문서는 위의 Owners와 적용 방법에서 연결합니다.

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
