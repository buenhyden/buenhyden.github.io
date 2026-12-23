---
title: "공통 지식 안내"
version: "2.1.0"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-23"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 공통 지식 안내

## 문서 개요

### 목적과 독자

에이전트가 이 저장소의 구조, 주제별 원본 소유자와 용어를 찾도록 안내합니다.
각 안내 문서는 주장의 원본 소유자를 명시합니다. 이 계층은 승인과 쓰기 권한을
부여하지 않으며 [승인 정책](../../docs/00.workspace/04.quality/0003-approval.md)과
[범위 정책](../governance/scopes.md)을 대신하지 않습니다.

### 책임과 적용 범위

포함:

- 저장소의 목적·영역·진입점·명령 소유자를 연결하는 지도
- 저장소에서 고정된 의미로 쓰는 공통 거버넌스 용어

제외:

- 게시 글 본문과 콘텐츠 패키지의 복제
- 요구사항·설계·명세·정책·Skill의 두 번째 본문
- 자격증명·비밀값과 비밀값처럼 보이는 예시
- 현재 Task가 소유하는 진행과 실행 증거

## 내용 계약

### 입력과 전제

이 폴더의 현재 파일과 아래 Owners에 연결한 소유 문서가 기준입니다. 따로 준비할 것은 없습니다.

### 본문과 규칙

#### Current Contents

##### Paths

| Path                             | Purpose                         |
| :------------------------------- | :------------------------------ |
| [project-map.md](project-map.md) | 저장소 지도: 영역과 원본 소유자 |
| [glossary.md](glossary.md)       | 공통 실행·거버넌스 용어의 정본  |

##### Owners

| 분류        | 질문                                     | 진입점                               |
| :---------- | :--------------------------------------- | :----------------------------------- |
| 저장소 지도 | 이 주제와 명령의 소유자는 어디에 있는가? | [project-map.md](project-map.md)     |
| 용어        | 공통 거버넌스 용어의 정의는 무엇인가?    | [Repository Vocabulary](glossary.md) |

지도는 `Canonical Owners`에서 주장의 원본을 확인합니다. [Repository Vocabulary](glossary.md)는
공통 용어의 의미 정의 정본이며, 절차와 권한은 각 용어의 Policy Owner가 소유합니다.

- [에이전트 운영](../governance/agent-operation.md)
- [문서 정책](../../docs/00.workspace/03.process/0003-documentation.md)

## 적용과 확인

### 적용 방법

Maintenance:

파생 안내의 유지·무효화·승격은 [에이전트 운영 정책](../governance/agent-operation.md)이,
파생 사실의 필수 항목과 무효화 절차는
[사실의 출처와 무효화](../governance/agent-operation.md#fact-provenance-and-invalidation)가
소유합니다. 용어집을 제외한 이 폴더의 안내 표는 원본 위치를 연결하는 탐색 정보이며 원본 내용 전체를
검증했다는 증거가 아닙니다. 원본을 찾기 어려운 경우에만 안내를 추가하고
`Canonical Owners`로 출처를 연결하며, 요약을 원본보다 우선하지 않습니다. 진행 기록과
재검토 증거는 해당 Task가 보관합니다.

- [공통 진입점](../README.md)
- [작업공간 정책](../../docs/00.workspace/01.project/0001-workspace.md)

### 확인 기준

용어집은 Registry의 `governance/vocabulary`, 저장소 지도는 `governance/knowledge` 프로필을 따르며
수명주기 상태는 draft, in-review, active, deprecated, superseded, retired입니다. 원본이 사라지거나
소유자가 바뀐 안내는 위 유지 규칙에 따라 무효화하고 현재 소유자로 연결합니다.

```bash
node scripts/validation/validate-document-profiles.mjs --check
```

## 관계와 출처

### 관련 문서

함께 읽을 문서는 위의 Owners와 적용 방법에서 연결합니다.

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
