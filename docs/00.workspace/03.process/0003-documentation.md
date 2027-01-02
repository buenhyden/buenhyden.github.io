---
title: "문서 거버넌스 정책"
version: "3.11.2"
type: "governance/workspace-process-policy"
status: "active"
owner: "doc-governor"
updated: "2027-01-02"
artifact_id: "WS-PRC-0003"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "operator Stage 00 migration approval (2026-12-14)"
---

# 문서 거버넌스 정책

## 문서 개요

### 목적과 독자

이 정책은 저장소 내 문서의 권한, 배치, 식별자, 작성 언어, 교차 링크, 그리고 Stage 99 프로필 연결 규칙을 소유합니다. `docs/`, `.agents/` 및 공급자 루트 문서를 작성·검토하는 유지보수자와 에이전트가 읽습니다.

### 책임과 적용 범위

각 문서의 의미는 해당 단계의 소유 문서가 정의합니다. `docs/99.templates/registry.json`은 경로 매칭, 프로필 식별자, 프런트매터, 필수 섹션, 수명주기 허용값, 템플릿 바인딩의 유일한 기계 판독 원본입니다.

거버넌스는 `docs/00.workspace/` 아래 워크스페이스 정책과 `.agents/governance/` 아래 에이전트 정책으로 구성됩니다. 모든 의미는 하나의 작성 원본만 가지며, 다른 파일은 이를 인용하거나 원본에서 생성됩니다. 이 저장소의 거버넌스는 최초 1회 복사에서 출발해 현재 이 저장소에서 독립적으로 유지보수하며, 다른 저장소가 임의로 덮어쓰거나 자동 동기화하지 않습니다.

## 내용 계약

### 입력과 전제

현재 요청, 변경된 파일, 그리고 아래에 연결된 소유 문서가 기준 입력입니다.

### 본문과 규칙

#### 규범 규칙 표

##### Common Contract Adoption

공통 계약은 그 판본이 이 저장소의 실제 생산자와 소비자에 적용되고 검증기로 확인되었을 때만 채택(`adopted`)된 것으로 봅니다. 지역 차이는 조건, 소유자, 검증 수단, 종료 조건이 명시된 경우에만 예외로 인정합니다.

| Contract                       | 저장소 작성 원본                                                | 채택 현황                                                                                                |
| :----------------------------- | :-------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------- |
| repository-vocabulary          | [Repository Vocabulary](../../../.agents/knowledge/glossary.md) | 채택 완료; 도메인 용어는 [워크스페이스 용어집](../01.project/0002-workspace-glossary.md)에 배치          |
| workspace-document-role-design | Registry                                                        | Registry 전 프로필 채택 완료; `validate-document-profiles.mjs`가 공통 외피 누락 및 공통 섹션 중복을 차단 |
| QA-STAGES-1                    | [품질 정책](../04.quality/0002-quality.md#ci-gate-placement)    | 채택 완료: 모든 Git 단계가 명시적 소유자와 검증 증거를 보유                                              |

##### Stage Ownership

| Stage | 소유 영역                                                                                      | 비소유 영역                 |
| :---- | :--------------------------------------------------------------------------------------------- | :-------------------------- |
| 00    | 저장소 목적, 로컬 용어, 워크스페이스·구현 사이트 아키텍처, 프로세스, 품질, 환경, 유지보수 정책 | 사이트 기능 요구·변경 계약  |
| 01    | 구현 방식과 독립적인 지속적 사이트 요구사항                                                    | 실행 가능한 상세 인터페이스 |
| 03    | 진행 중 변경 패키지: Spec, design, Plan, Tasks                                                 | 운영자 교육 문서            |
| 05    | 사이트 가이드, 운영 정책, Runbook, 사고 기록, 포스트모템                                       | 워크스페이스 공통 정책      |
| 90    | 조사, 감사, 참조 데이터                                                                        | 규범적 규칙                 |
| 99    | 템플릿, 프로필, JSON 스키마, 수명주기 어휘                                                     | 프로젝트 구조 결정          |

##### Identity and Path Rules

워크스페이스 제어 평면 기술서, `buenhyden.github.io`의 상시 구현 기준선 아키텍처, 그리고 지속적 워크스페이스 아키텍처 결정 기록은 `docs/00.workspace/02.architecture/`(`WS-AD-####`, `WS-ADR-####`)에 둡니다. 아직 구현되지 않은 설계는 해당 Spec 패키지의 `design.md`에 두며, 패키지 제거 전 무엇을 어디로 승격할지는 [아키텍처 승격](0002-document-lifecycle.md#architecture-promotion)이 정합니다. Stage 02 번호와 `PROD-` 식별자는 은퇴했으며 다시 사용하지 않습니다.

| 폴더                                            | 프로필 (`type`)                                 | `artifact_id` |
| :---------------------------------------------- | :---------------------------------------------- | :------------ |
| `00.workspace/01.project/`                      | `governance/workspace-project`                  | `WS-PRJ-####` |
| `00.workspace/01.project/####-*-glossary.md`    | `governance/workspace-glossary`                 | `WS-PRJ-####` |
| `00.workspace/02.architecture/01.descriptions/` | `governance/workspace-architecture-description` | `WS-AD-####`  |
| `00.workspace/02.architecture/02.decisions/`    | `governance/workspace-architecture-decision`    | `WS-ADR-####` |
| `00.workspace/03.process/`                      | `governance/workspace-process-policy`           | `WS-PRC-####` |
| `00.workspace/04.quality/`                      | `governance/workspace-quality-standard`         | `WS-QUA-####` |
| `00.workspace/05.environment/`                  | `governance/workspace-environment-spec`         | `WS-ENV-####` |
| `00.workspace/06.maintenance/`                  | `governance/workspace-maintenance-guide`        | `WS-MNT-####` |

- 이 폴더들의 문서는 `####-<kebab-slug>.md`로 명명하며, 파일명의 순번은 `artifact_id` 번호와 일치해야 합니다.
- Requirement 패키지는 `REQ-####`과 세부 ID(`REQ-####-FR-####` 등)를 사용합니다. Spec 패키지는 `SPEC-####`과 구성원 `SPEC-####-DESIGN-0001`, `SPEC-####-PLAN-####`, `SPEC-####-TSK-####`을 사용하며 Task 파일은 `01.tasks/tsk-####-<slug>.md`입니다. 설계 국소 결정은 해당 패키지 내부에서 `DEC-####`을 사용합니다.
- Stage 05는 `GDE-####`, `POL-####`, `RUN-####`, `inc-<year>-####`을, Stage 90 구성원은 `m####-<slug>.md`를 사용합니다.
- `title`에 `artifact_id`를 중복 기재하지 않습니다. 마지막 변경일 키는 `updated` 하나만 사용합니다.
- 식별자는 네임스페이스 내에서 유일하며 활성 문서나 은퇴 행이 보유하는 동안 재사용할 수 없습니다.
- `supersedes`와 `superseded_by`는 한 줄 YAML flow sequence로 작성합니다.

##### Reader Purpose and Proportional Structure

Requirement는 이해관계자·기능·비기능·인터페이스 요구를 소유합니다. Architecture Description은 arc42와 C4를 비례적으로 적용해 맥락, 경계, 책임, 독자가 필요한 관점을 다룹니다. ADR은 영향이 큰 결정 하나와 검토 대안을 기록하며, `active` ADR은 덮어쓰지 않고 새 ADR로 대체(`superseded`)합니다. 채택되지 않은 선택지는 별도 ADR로 만들지 않고 채택된 결정의 기각 대안으로 기록합니다. Guide는 하나의 독자 목적을, Policy는 의무와 예외를, Runbook은 중단 조건과 복구가 포함된 반복 실행 명령 순서를 소유합니다. Incident는 관측된 영향을 기록하며, Postmortem은 비난 없는(blameless) 회고로 모든 조치에 소유자를 지정합니다. Stage 90 문서는 정책이 아니라 참조·증거입니다.

##### Language and Link Rules

문서 작성 언어는 하나의 기준으로 결정합니다: 사람이 판단·학습·운영하기 위해 주로 읽는 문서인가, 아니면 AI 에이전트 런타임이 직접 소비해 실행하는 문서인가?

| 언어   | 대상 문서                                                                                                                                                                                                        |
| :----- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 한국어 | 모든 `README.md`, `docs/00.workspace/` 아래 사람 대상 워크스페이스 문서(`01.project`~`06.maintenance` 전체), Requirements, Specs, designs, Plans, Stage 05, Stage 90 (기술 용어·명령어·경로·규칙 ID는 영어 허용) |
| 영어   | Tasks(`03.specs/*/01.tasks/*`), 모든 `AGENTS.md` 및 `CLAUDE.md`, 그리고 `.agents/`, `.claude/`, `.codex/` 아래 AI 소비 런타임 표면 전체                                                                          |

정책 문서는 한국어 단일 정본으로 유지하며 두 언어로 중복 작성하지 않습니다. 이미 닫힌 과거 기록 문서는 소급 번역하지 않습니다.

모든 링크는 이 저장소 안에서 해석되는 상대 Markdown 링크여야 합니다. 링크는 아래 네 가지 유형으로 구분하며 각각 정방향으로 한 번만 작성합니다:

| 유형       | 방향                                                              |
| :--------- | :---------------------------------------------------------------- |
| Normative  | 규칙을 적용받는 문서 → 해당 규칙의 현행 소유 문서                 |
| Evidence   | Task Evidence 행 → 이를 입증하는 관측·검증 산출물                 |
| Historical | 현행 문서 → 제거된 문서 (링크하지 않고 ID와 현행 소유자로만 인용) |
| Navigation | `README.md` 색인, 관련 문서 목록, 단계 라우터                     |

Stage 03은 임시 단계이므로 영속 문서는 Stage 03의 단계 루트(`README.md` 또는 `AGENTS.md`)로만 앵커 없이 링크할 수 있습니다. Stage 90 증거 문서는 Stage 03 내부를 링크할 수 있습니다.
`scripts/validation/validate-cross-links.mjs`가 이 외의 임시 단계 참조를 차단합니다.

###### Diagram Rules

다이어그램은 본문이나 표만으로 답하기 어려운 질문을 설명할 때만 추가합니다. 다이어그램은 아래 형식을 따르며 Mermaid 텍스트가 유일한 원본입니다:

```text
<!-- DIAGRAM:START id="<kebab-id>" type="<context|architecture|process|recovery>"
mermaid:
<Mermaid text with at most nine nodes, each written as id["Name<br/>detail"]>
-->

![<what the diagram shows>](<relative path>/03.diagrams/<kebab-id>.svg)

<!-- DIAGRAM:END -->
```

- `docs/00.workspace/` 문서의 SVG는 `docs/00.workspace/02.architecture/03.diagrams/`에 저장합니다. 다른 단계 문서에는 SVG 다이어그램을 두지 않으며, 사이트와 함께 배포되는 `public/`에도 두지 않습니다. `design.md`는 코드 펜스 `mermaid` 블록으로만 다이어그램을 표시하며, 구조가 기준선으로 승격될 때 SVG를 생성합니다.
- `type`은 다이어그램의 목적과 `WS-AD` 내 배치 절을 결정합니다:

  | `type`         | 표현 대상                         | `WS-AD` 배치 절          |
  | :------------- | :-------------------------------- | :----------------------- |
  | `context`      | 시스템 경계, 사용자, 외부 시스템  | 제어 평면 및 시스템 경계 |
  | `architecture` | 구성 요소, 폴더, 계층, 라우트     | 구성 요소와 인터페이스   |
  | `process`      | 순서가 있는 단계, 요청 흐름, 상태 | 실행·수명주기 관점       |
  | `recovery`     | 장애 상황과 복구 경로             | 실행·수명주기 관점       |

- 기준선 기술서(`WS-AD`)에는 코드 펜스 `mermaid` 블록을 두지 않고 위 `DIAGRAM:START/END` + SVG 형식만 사용합니다.
- 본문 설명을 먼저 쓰고 다이어그램을 뒤에 배치하며, 다이어그램만을 위한 별도 제목을 만들지 않습니다. 정책 문서에서는 해당 규칙을 서술하는 절에 배치하며, 결정 기록(`WS-ADR`)에는 다이어그램을 두지 않고 관련 구조 기술서에 배치합니다.
- 문서 소유자가 다이어그램을 함께 소유합니다. 아키텍처 폴더 `README.md`는 모든 다이어그램의 출처 문서와 절을 목록으로 유지합니다. 본문과 다이어그램이 다르면 본문이 우선합니다.
- 단일 SVG가 `prefers-color-scheme`으로 라이트·다크 테마를 모두 지원하며 블로그 테마 색상을 사용하고 외부 리소스를 불러오지 않으며 크기는 32 KiB 미만으로 유지합니다.
- 다이어그램이 나타내는 라우트·워크플로·콘텐츠 필드·문서 상태가 바뀌면 같은 변경에서 Mermaid 원본과 SVG를 함께 갱신합니다. 구체 절차는 [diagram-patterns 스킬](../../../.agents/skills/diagram-patterns/SKILL.md)이 소유합니다.
- SVG는 Mermaid 텍스트의 SHA-256 해시를 `data-mermaid` 속성에 기록합니다. `validate-document-diagrams.mjs`는 해시 불일치 시 기대값을 출력하고 두 소스의 문구·화살표 일치, 폴더, 배치 절, 목록 등재를 검사합니다. 라벨의 시각적 배치 위치는 검증기가 판단하지 못하므로 리뷰어가 확인합니다.

###### Writing Form

| 요소                     | 규칙                                                                                             |
| :----------------------- | :----------------------------------------------------------------------------------------------- |
| 레지스트리 등록 제목·열  | 등록된 문자열 그대로 유지하며 임의 번역하지 않음                                                 |
| 작성자가 추가하는 소제목 | 문서의 언어에 맞춰 H4 이하로 작성                                                                |
| 문장 종결                | 한국어는 `합니다` 체(표 셀과 짧은 목록은 명사구 허용); 영어는 현재 시제, 절차 단계는 명령형 사용 |
| 용어                     | 용어집 표기를 따르며 하나의 개념에 하나의 용어만 사용                                            |
| 경로·명령어·ID·상태값    | 인라인 코드(`` `...` ``)로 표기하며 번역하지 않음                                                |
| 날짜                     | `YYYY-MM-DD`; 시각은 시간대 오프셋 포함                                                          |
| 인용문                   | 원문 언어를 유지하고 인용임을 명시                                                               |
| 해당 없는 섹션           | 선택 섹션은 생략하고, 필수 섹션은 해당 없음을 사유와 함께 명시                                   |

템플릿의 작성 안내는 생성될 문서의 언어로 작성하며 `작성 안내:` 또는 `Author prompt:`로 시작합니다. 실제 내용을 채워 마지막 자리표시자를 지울 때 안내 주석도 함께 삭제합니다.

`lifecycle` 키(`draft`, `active`, `deprecated`)는 `status`가 실행 상태인 Task·Incident 또는 `status`가 없는 런타임 파일에서 문서 효력을 표시할 때만 사용합니다. 그 밖의 문서에는 쓰지 않습니다.

###### Korean Writing Rules

한국어 본문은 국립국어원 어문 규범([한글 맞춤법](https://korean.go.kr/kornorms/regltn/regltnView.do?regltn_code=0001&regltn_no=182), [외래어 표기법](https://korean.go.kr/kornorms/regltn/regltnView.do?regltn_code=0003&regltn_no=425))을 따릅니다.

`docs/` 바깥의 파일은 결정 근거로 Spec·Task·ADR 번호를 인용하지 않고 현행 규칙 자체를 직접 서술합니다.

#### 상태 전이 및 승인 절차

1. 기존 의미 소유자와 유일한 Registry 경로 매치를 확인합니다.
2. 바인딩된 템플릿과 프로필의 식별자 계약을 적용합니다.
3. 해당 단계의 질문에 답하는 최소 분량으로 문서를 작성합니다.
4. 구성원이나 탐색 경로가 바뀌면 폴더 `README.md`를 함께 갱신합니다.
5. 허용된 링크 방향만 사용합니다.
6. 메타데이터, 필수 섹션, 수명주기, 교차 링크를 검증합니다.

현행 효력이 끝난 문서의 처분은 [문서 수명주기 정책](0002-document-lifecycle.md)이 소유합니다. 문서 권한 변경은 [리뷰 증거 등급](../04.quality/0002-quality.md#review-evidence-grades)에 따라 운영자가 검토하며, 에이전트 리뷰는 참고 조언이지 사람 승인을 대신하지 않습니다.

#### 예외 처리 및 만료 규칙

Registry에 등록된 기계 소비자는 문서 경로를 직접 읽을 수 있습니다. 이러한 참조는 Markdown 링크가 아니며 해당 소비자의 계약을 따릅니다.

## 적용과 확인

### 적용 방법

[Stage Ownership](#stage-ownership)과 [Identity and Path Rules](#identity-and-path-rules)를 기준으로 [작성 워크플로](#상태-전이-및-승인-절차)를 따릅니다.

### 확인 기준

```bash
node scripts/validation/validate-document-profiles.mjs --check
node scripts/validation/validate-cross-links.mjs
node scripts/validation/validate-document-index-parity.mjs --requirement-directory docs/01.requirements
node scripts/validation/validate-document-index-parity.mjs --architecture-description-directory docs/00.workspace/02.architecture/01.descriptions
node scripts/validation/validate-document-index-parity.mjs --adr-directory docs/00.workspace/02.architecture/02.decisions
node scripts/validation/validate-document-diagrams.mjs
npm run format:check
```

## 관계와 출처

### 관련 문서

- `requires`: [문서 수명주기 정책](0002-document-lifecycle.md) — 생성, 상태 전이 그래프, 완료, 은퇴 규칙 소유.
- `requires`: [SDLC](0001-sdlc.md) — 단계-페이즈 경계 및 지속적 의미 승격 규칙 소유.
- `requires`: [Stage 99](../../99.templates/README.md) — 기계 판독 Registry 프로필, 스키마, 템플릿 소유.
- `requires`: [품질 정책](../04.quality/0002-quality.md) — 리뷰 증거 등급과 CI 게이트 배치 소유.
- `related`: [레지스트리 기반 문서 거버넌스 아키텍처](../02.architecture/01.descriptions/0003-document-governance-and-registry.md) — 문서 거버넌스와 검증기 아키텍처 관점.
- `related`: [아카이브 없는 단일 형식 레지스트리 문서 거버넌스 결정](../02.architecture/02.decisions/0002-registry-enforced-governance-without-archive.md) — 단일 형식 강제와 아카이브 제거 결정 기록.

### 외부 근거

- [arc42](https://arc42.org/), [C4](https://c4model.com/), [ADR](https://adr.github.io/), [Diátaxis](https://diataxis.fr/)는 문서 목적과 구조 설계의 참고 기준이며 실행 권한을 부여하지 않습니다.
