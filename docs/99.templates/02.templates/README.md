---
title: "템플릿 자원 안내"
version: "3.1.1"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-23"
scope:
  subject: "pages"
  layer: "template"
adoption: "Operator design request, 2026-11-20; execution and acceptance remain in the owning Task."
---

# 템플릿 자원 안내

## 문서 개요

### 목적과 독자

문서를 새로 만들며 쓸 템플릿의 범주를 찾는 독자를 안내합니다. 대상 프로필은 [Registry](../registry.json)에서
선택하고 작성 안내는 [Stage 99](../README.md)에서 확인합니다.

### 책임과 적용 범위

등록된 작성 양식의 직계 범주를 안내합니다. Native 형식은 각 원본 계약을 사용합니다.
권한과 실행·검증·인수는 각 소유 문서가 기록합니다.

## 내용 계약

### 입력과 전제

대상의 Registry profile과 공통 계약을 먼저 읽고 현재 의미 소유자를 확인합니다.

### 본문과 규칙

#### Current Contents

##### Paths

| Path                                            | Purpose                                                             |
| :---------------------------------------------- | :------------------------------------------------------------------ |
| [00.workspace/](./00.workspace/)                | 워크스페이스 정책·구조·환경·유지보수·품질 문서와 용어집             |
| [01.requirements/](./01.requirements/)          | Requirement Package                                                 |
| [02.architecture/](./02.architecture/)          | 아키텍처 설명과 ADR                                                 |
| [03.specs/](./03.specs/)                        | Spec·Plan·Task와 인터페이스 계약                                    |
| [05.operations/](./05.operations/)              | Guide·Policy·Runbook·Incident·Postmortem                            |
| [90.references/](./90.references/)              | 감사·자료·연구 패키지와 구성원                                      |
| [91.agent-governance/](./91.agent-governance/)  | 역할·Skill·지식·프롬프트 계약                                       |
| [92.runtime/](./92.runtime/)                    | Claude·Codex·Antigravity 역할 투영, Codex 구성과 공급자 문서        |
| [93.common/](./93.common/)                      | 규칙 문서, 탐색 README와 작업 루트 `AGENTS.md`                      |
| [94.evaluations/](./94.evaluations/)            | 평가 증거                                                           |
| [config/templates/](../../../config/templates/) | 게시 콘텐츠(Entry·Topic·Series·Project·Skill·About·Privacy) 표준 틀 |

##### Owners

정확한 파일과 바인딩은 Registry에서 확인합니다. 이 수동 범주 라우터가 사람용
카탈로그이며 변하는 파일 목록과 별도 생성기를 복제하지 않습니다. 하위 범주 README와
미등록 파일은 템플릿 집합 검증기가 거부합니다.

- [레지스트리](../registry.json)
- [문서 정책](../../00.workspace/03.process/0003-documentation.md)

## 적용과 확인

### 적용 방법

대상의 정확한 Registry 프로필을 선택하고 연결된 양식을 복사합니다.
양식 기본값은 실제 승인·실행·게시 증거를 만들지 않습니다.

Spec·Plan·Task 양식은 Registry에 등록된 수용 기준·작업 단위·증거 표를 담고, Task
양식은 기준별 수용 결정 표를 함께 담습니다. 세 양식의 기본 `draft`는 복사 시작값입니다.

최초 기록 전에 승인이나 착수가 실제로 있었다면 Registry의 비종단 `lifecycle.entry`
안에서 현재 상태를 쓰고, 권한·입력·실행 근거를 Task에 남깁니다. 형식상 중간 상태
커밋은 만들지 않습니다. 허용된 시작값만으로 승인·수용이 인증되지는 않으며 완료·취소
상태로 새로 만들 수 없습니다.

역할별 소주제 작성:

H1은 실제 문서 제목 하나로 두고 공통 H2/H3 이름과 순서를 그대로 사용합니다.
역할별 본문은 `내용 계약 / 본문과 규칙` 아래 H4/H5로 작성합니다. 아래 표는 역할 payload의
안내이며 공통 외피의 소제목을 바꾸거나 새 필수 책임을 만드는 근거가 아닙니다. 목적, 범위, 전제,
적용 방법, 확인 기준은 역할별 본문이 아니라 해당 공통 H3에 씁니다.

| 역할                         | 역할별 본문에 담을 내용                                            |
| ---------------------------- | ------------------------------------------------------------------ |
| README                       | 직접 구성, 실패 조치, 현재 원본                                    |
| Requirement                  | 문제와 이해관계자, 기능·품질·제약 ID, 측정 조건·단위·수용 기대     |
| Architecture Description·ADR | 경계·구성·상호작용·배포, 대안과 선택 이유·결과·후속 결정           |
| Spec                         | 입력과 동작·인터페이스, 전체 AC ID·측정·실패와 권한 경계           |
| Plan                         | AC별 작업과 의존·Task·예정 검사, 위험과 데이터 포함 복구           |
| Task                         | 실행·차단·재개 조건, 관측·기준별 판정·승격                         |
| Guide·Policy·Runbook         | 설명과 정상 흐름, 의무·예외의 결정자, 실제 트리거·명령·중단·복구   |
| Incident·Postmortem          | 실제 시각과 영향·복구 근거, 원인/추정 구분, 후속 owner와 열린 조치 |
| Audit·Research·Data          | 관측 범위와 시점, 출처와 증거 강도, 해석 한계와 갱신 조건          |

등록된 양식의 자리표시자를 실제 사실로 채우고 작성 안내 주석을 제거합니다. Native 산출물은 선언된 payload만 추출합니다.

### 확인 기준

공통 외피와 역할별 의미·표가 검증기에 통과하는지 확인합니다. Native 실행이나 사용자 인수를 정적 검사로 대체하지 않습니다.

## 관계와 출처

### 관련 문서

- [작성 안내](../README.md)
- [문서 레지스트리](../registry.json)

### 외부 근거

외부 연구의 적용은 공통 계약과 문서 정책이 소유합니다. 이 탐색 문서는 새 외부 의무를 추가하지 않습니다.
