---
title: "문서 템플릿 안내"
version: "3.0.1"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-18"
scope:
  subject: "pages"
  layer: "template"
adoption: "Current P04 design request, 2026-11-20; execution and acceptance remain in the owning Task."
---

# 문서 템플릿 안내

## 문서 개요

### 목적과 독자

이 저장소의 문서 틀과 기계 계약, 실제 작성 경로를 찾는 독자를 안내합니다. 독자는 문서를 새로 만드는 사람과
`doc-governor`, `template-patcher` 역할입니다.

### 책임과 적용 범위

이 안내는 이 저장소의 템플릿 정의를 설명합니다. 권한과 실행, 검증, 인수는 각 소유 문서가 기록합니다.

## 내용 계약

### 입력과 전제

대상의 Registry 프로필과 공통 계약을 먼저 읽고 현재 의미 소유자를 확인합니다.

### 본문과 규칙

#### Responsibility

##### Purpose

재사용할 수 있는 문서 틀과 기계 계약을 찾는 Stage 99 진입점입니다. [registry.json](registry.json)이 경로, 프로필,
메타데이터, 필수 섹션, 수명주기, 안정 식별자, 템플릿 선택을 소유하며, 이 README는 사용법과 진입 경로를 안내합니다.
공통 정책과 SDLC는 Stage 00, 요구, 구조, 변경, 운영, 참조는 각 단계에서 찾습니다. 게시 글·프로필·프로젝트·기술 문서의
형식과 표준 Markdown 템플릿은 이 Registry가 아니라 `config/taxonomy/`, `config/schemas/`, [config/templates/](../../config/templates/)의 콘텐츠 계약이 소유합니다.

##### Excluded Responsibilities

이 경로의 문서와 직접 자식을 안내합니다. 권한과 실행 상태는 연결된 정책과 Task가 소유합니다.

#### Current Contents

##### Paths

| Path                                      | Purpose                                                  |
| :---------------------------------------- | :------------------------------------------------------- |
| [AGENTS.md](AGENTS.md)                    | 이 단계에서 작업하는 에이전트의 역할, Skill, 규칙, 검사  |
| [registry.json](registry.json)            | 프로필과 템플릿 바인딩의 유일한 형식 원본                |
| [01.contracts/](./01.contracts/)          | 레지스트리와 작성 문서 메타데이터를 검증하는 JSON Schema |
| [02.templates/](./02.templates/README.md) | 의미별로 복사할 수 있는 템플릿 폴더                      |

##### Owners

`01.contracts/`는 레지스트리와 프로필 구조, 프로필의 frontmatter 규칙, 작성 문서의 공통 메타데이터와
TemplateDefinition 레코드를 검증합니다. Spec 템플릿 안의 `contracts/`는 변경 패키지가 쓰는 인터페이스 틀이므로 역할이 다릅니다.

- [문서 정책](../00.workspace/03.process/0003-documentation.md)
- [수명주기 정책](../00.workspace/03.process/0002-document-lifecycle.md)
- [작업 흐름](../00.workspace/03.process/0001-sdlc.md)
- [승인 경계](../00.workspace/04.quality/0003-approval.md)

#### Usage

##### Entry Points

Authoring Workflow:

기존 의미 소유자를 확인한 뒤 Registry에서 대상 프로필과 바인딩된 템플릿을 고릅니다. 자리표시자를 실제 사실로 채우고
`<!-- 작성 규칙: ... -->` 주석은 작성을 마치면 지웁니다. 상대 링크는 템플릿이 아닌 작성 대상의 위치에서 해석합니다.
템플릿의 시작 상태와 `version` 기본값은 새 문서의 시작값일 뿐 승인, 실행, 공개의 증거가 아닙니다.

공통 H2는 `문서 개요`, `내용 계약`, `적용과 확인`, `관계와 출처` 순서이며 각 H3는 공통 계약에 고정됩니다.
역할별 본문은 `내용 계약 / 본문과 규칙` 아래 H4와 H5로 씁니다. `scope`는 실제 subject와 layer(`workspace`,
`product`, `agent`, `provider`, `template`, `reference`)를 적습니다.

Writing and Evidence:

정확한 작성, 형식, 식별자 규칙은 Registry와 [문서 정책](../00.workspace/03.process/0003-documentation.md),
검증 주장은 [품질 정책](../00.workspace/04.quality/0002-quality.md), 완료와 종료는
[수명주기 정책](../00.workspace/03.process/0002-document-lifecycle.md)이 소유합니다. 템플릿은 시작점이며 정책이나
구현 증거가 아닙니다. 로컬 검증을 원격 CI, 공개, 배포 성공으로 해석하지 않습니다. UI 체계의 원본은 [DESIGN.md](../../DESIGN.md)입니다.

- [템플릿 탐색](./02.templates/README.md)
- [에이전트 진입](AGENTS.md)

##### Checks

```bash
node scripts/validation/validate-document-profiles.mjs --check
node scripts/validation/validate-cross-links.mjs
```

## 적용과 확인

### 적용 방법

등록된 양식의 자리표시자를 실제 사실로 채우고 작성 안내 주석을 제거합니다.

### 확인 기준

공통 외피와 역할별 의미, 표가 검증기를 통과하는지 확인합니다. 정적 검사로 사용자 인수를 대신하지 않습니다.

## 관계와 출처

### 관련 문서

- [문서 레지스트리](registry.json)
- [템플릿 탐색](./02.templates/README.md)

### 외부 근거

외부 연구의 적용은 공통 계약과 문서 정책이 소유합니다. 이 탐색 문서는 새 외부 의무를 추가하지 않습니다.
