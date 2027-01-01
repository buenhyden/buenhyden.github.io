---
title: "문서 수명주기 정책"
version: "4.12.1"
type: "governance/workspace-process-policy"
status: "active"
owner: "doc-governor"
updated: "2027-01-02"
artifact_id: "WS-PRC-0002"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "operator Stage 00 migration approval (2026-12-14)"
---

# 문서 수명주기 정책

## 문서 개요

### 목적과 독자

이 정책은 저장소 내 거버넌스 문서가 생성·유지·완료·은퇴되는 전체 수명주기를 소유합니다. 프로필별 형식, 상태 그래프, 표 바인딩은 Stage 99 Registry가 소유하고 검증기 스크립트가 이를 실행합니다.

`docs/` 아래 문서를 작성·갱신·완료·대체·은퇴하는 유지보수자와 에이전트가 읽습니다.

### 책임과 적용 범위

Stage 01, 03, 05, 90의 거버넌스 문서에 적용됩니다. Stage 00과 Stage 99는 정책과 형식의 상시 기준선으로 제자리에 유지됩니다. 릴리스는 문서 수명주기 이벤트가 아니며 태그·GitHub Release·Pages 배포는 [Git 정책](0004-git.md#release-tags)이 소유하고 어떤 문서 상태도 이를 복제하지 않습니다. `content/`의 게시 글은 이 정책이 아니라 콘텐츠 계약을 따릅니다.

## 내용 계약

### 입력과 전제

- `docs/99.templates/registry.json`은 프로필 형식, 수명주기 그래프, 진입 상태, 표 바인딩의 유일한 기계 판독 원본입니다.
- 식별자와 단계 소유권은 [문서 정책](0003-documentation.md)이, 단계 게이트와 영수증 형식은 [SDLC](0001-sdlc.md)가 소유합니다.

### 본문과 규칙

#### 규범 규칙 표

| 영역        | 규칙 요약                                                                                    | 강제 수단                                                                            |
| :---------- | :------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------- |
| Creation    | Registry 프로필 1건을 해석해 현행 형식을 따르고, 현행 소유자가 보유한 순번을 재사용하지 않음 | `validate-document-profiles.mjs --check`, `audit-lifecycle-transitions.mjs --staged` |
| Maintenance | 프로필 상태 전이 그래프와 현행 형식만 따르며, 의미 변경 시 재검토·재승인을 거침              | `audit-lifecycle-transitions.mjs --staged`, `audit-metadata-revision.mjs`            |
| Completion  | Spec이 수용, Plan이 작업 단위, Task가 증거를 소유하고 최종 Task가 승격 영수증을 소유함       | `audit-package-coherence.mjs --check`                                                |
| Retirement  | 지속적 의미 승격 → 소비자 재연결 → 종료 상태 설정 → 은퇴 행 기록 → 본문 삭제 순서 준수       | `validate-document-index-parity.mjs`, `validate-cross-links.mjs`                     |
| Archive     | 별도 아카이브 단계 없음; 삭제된 본문의 유일한 사본은 Git 이력                                | `validate-document-profiles.mjs --check`                                             |

##### Creation

새 문서를 만들기 전에 기존 의미 소유자를 먼저 찾습니다. Registry 프로필 정확히 1건을 해석해 그 형식을 따릅니다. 다음 순번은 현재 활성 문서와 은퇴 행이 보유한 가장 큰 순번에 1을 더한 값이며, 비어 있는 네임스페이스는 `0001`부터 시작합니다. 템플릿은 진입 상태와 초기 버전만 채워 줄 뿐 어떠한 승인도 성립시키지 않습니다.

##### Maintenance

메타데이터는 프로필의 상태 전이 그래프를 따릅니다. `approved` 상태의 Spec·Plan·Requirement 또는 `active` 상태의 아키텍처 기술서·Stage 05 Guide/Runbook/Policy의 의미를 변경할 때는 `in-review`로 되돌려 새 승인을 받아야 합니다. 해당 Requirement를 연결한 진행 중 Spec도 함께 `in-review`로 전환됩니다. 그 변경을 명시한 Spec의 승인이 곧 새 승인이 되며 대상 문서는 `active`를 유지할 수 있습니다. Stage 00 정책의 의미 역시 다른 경로로 임의 변경하지 않습니다.
문구·포맷 교정은 현행 상태를 유지하며, 비교 검토를 통과해 [아키텍처 승격](#architecture-promotion)을 받은 기준선 기술서도 현행 상태를 유지합니다. `version`, `updated` 및 영향받는 단계 `README.md`는 같은 변경에서 함께 갱신합니다.

승인된 Spec 또는 Plan이 `in-review`로 돌아갈 때는 다음 순서를 따릅니다:

1. 개정 변경에서 해당 문서를 `in-review`로 설정하고, 패키지의 `ready` 또는 `in-progress` 상태인 모든 Task·실행 항목을 `blocked`로 전환한 뒤 `Blockers and Decisions`에 대기 중인 승인과 이전 상태를 기록합니다. 작업은 즉시 중단합니다.
2. 재승인 후 문서를 `approved`로 되돌리고 중단했던 각 Task·항목을 이전 상태로 복구합니다.
3. 승인이 거절되면 승인되었던 기존 문구를 복원하고 문서를 `approved`로 되돌린 뒤, 중단했던 Task·항목을 복구하거나 Task를 `cancelled`로 취소합니다. 취소 시 필수 수용 기준은 패키지의 다른 Task로 이전해야 하므로, 패키지에 Task가 하나뿐이라면 새 Task를 먼저 추가해야 합니다.

<!-- DIAGRAM:START id="approved-document-revision" type="process"
mermaid:
flowchart LR
  approved["approved<br/>Spec or Plan"] ==>|NEW MEANING| review["in-review<br/>awaits approval"]
  review ==>|REVIEW ENDS| approved
  open["ready, in-progress<br/>Task or item"] ==>|WORK STOPS| blocked["blocked<br/>earlier state recorded"]
  blocked ==>|WORK RESUMES| open
  blocked -.->|IF REFUSED| cancelled["cancelled<br/>criteria moved first"]
-->

![State diagram: a change of meaning moves an approved document to in-review and blocks its open work; when the review ends the document is approved again and the work resumes or, after a refusal, may be cancelled](../02.architecture/03.diagrams/approved-document-revision.svg)

<!-- DIAGRAM:END -->

작업 완료 전에 경계·인터페이스·`DEC` 결정이 바뀌면 `design.md`도 같은 절차를 따릅니다. 이때 Spec이 함께 이동하며 작업 단위나 검증이 바뀌면 Plan도 함께 이동합니다. 설계와 소폭 다른 세부 구현 차이는 Task에만 기록합니다.

다이어그램의 윗줄은 문서 상태, 아랫줄은 진행 중인 작업 상태입니다. 두 줄은 함께 움직여 검토 시작 시 작업이 멈추고, 새 문구가 승인되거나 기존 문구가 복원되어 검토가 끝난 뒤에만 재개됩니다.

의미가 바뀐 기준에는 새로운 증거와 새로운 수용이 필요합니다. 진행 중 Task는 해당 기준의 `Acceptance`를 `pending`으로 되돌리며, 이미 `completed`된 Task의 행은 기록 그대로 보존하고 후속 Task가 그 기준을 인계받습니다. 기준을 인계받는 Task(재개 또는 취소로 인한 이관 포함)에는 해당 기준을 배정하는 Plan 작업 단위가 있어야 합니다. 최종 Task가 `completed`된 패키지는 다시 열지 않으며, 변경된 의미는 새 Spec으로 시작합니다.

180일 넘게 갱신되지 않은 `active` 상태의 Guide, Runbook, 운영 정책은 `audit-metadata-revision.mjs` 보고 모드에 표시되며, 소유자가 검토 후 갱신하거나 은퇴시킵니다.

##### Current form only

Stage 01과 Stage 03은 현행 Registry가 바인딩하는 단일 형식만 사용합니다. 형식 변경은 읽는 코드와 쓰는 도구·문서를 같은 변경에서 함께 갱신하며, 이미 커밋된 과거 증거 행을 새 형식에 맞추려고 소급 수정하지 않습니다.

#### 상태 전이 및 승인 절차

##### Completion

Spec은 관찰 가능한 수용 기준을, Plan은 향후 작업 단위를, Task는 실제 실행 증거를 소유합니다. `NOT_RUN`은 `PASS`가 아니며 `NOT_APPLICABLE`로 필수 기준을 면제할 수 없고, 누락된 증거 또는 실패한 필수 검사는 종료를 차단합니다. 체크박스는 작성 보조 도구일 뿐 완료 기록이 아닙니다.

패키지에서 Task 순번이 가장 높은 최종 Task가 [SDLC](0001-sdlc.md#working-rules)의 승격 영수증을 소유합니다. 취소(`cancelled`)에는 기록된 결정 행이 필요하며 필수 기준이 빈 채로 남아서는 안 됩니다.

##### Task execution source

단일 작업 Task는 프런트매터 `status`를 작성하고, 다중 항목 Task는 프런트매터 `status` 없이 Execution Items 표의 각 행 상태를 작성합니다. `draft` 상태인 Spec·Plan 아래의 Task나 항목은 `ready`, `in-progress`, `blocked`, `completed`가 될 수 없으며, 최초 승인 전 첫 `in-review` 상태에서도 동일합니다. 한 번 승인되었다가 `in-review`로 돌아온 문서 아래에서는 `ready`나 `in-progress`가 될 수 없으며, `blocked`는 중단된 작업, `completed`는 그 재검토 이전에 끝난 작업(최종 Task 제외)에만 허용됩니다. 자동 검증기는 단일 리비전만 읽으므로 재검토 도중 완료된 작업, 승인 선행 여부, 변경된 기준보다 오래된 수용 여부는 변경 리뷰에서 확인합니다. `completed` Task는 실행 완료를 뜻할 뿐 수용을 뜻하지 않으며, 수용은 Criterion Acceptance 행이 소유합니다. 패키지 진행률은 Task에서 파생되는 보기이며 Spec이나 Plan에 역기록하지 않습니다.

##### Incident time

사고 발생 시각과 해결 시각은 Registry의 오프셋 포함 `date-time` 형식을 사용합니다. 해결 시각은 발생 시각보다 앞설 수 없으며 자정이나 시간대를 임의로 추정해 채우지 않습니다.

##### Retirement

문서가 완료(`completed`), 대체(`superseded`), 취소(`cancelled`), 은퇴(`retired`)되고 더 이상 진행 중인 작업이 본문에 의존하지 않을 때 다음 고정 순서로 단계에서 제거합니다:

1. 모든 지속적 의미를 현행 소유 문서로 옮깁니다.
2. 현행 소비자들의 링크와 참조를 새 소유자로 고칩니다.
3. 프로필이 허용하는 종료 상태를 설정합니다. 같은 변경에서 본문을 삭제할 때는 4단계 은퇴 행에 그 종료 상태를 기록합니다.
4. 해당 문서를 색인하는 `README.md`의 `Retired Documents` 표에 식별자, 최종 상태, 확정한 내용, `Current Owner`를 추가합니다.
5. 본문 파일을 삭제합니다.

Spec 패키지는 수용 행이 병합 전까지 제안 상태이므로 수용이 병합된 PR의 후속 PR에서 삭제합니다. Stage 90 문서의 마지막 인용을 제거하는 변경은 그 Stage 90 문서도 함께 은퇴시킵니다. 삭제에는 운영자 승인이 필요하며, 삭제를 명시한 Plan의 승인이 곧 그 삭제 승인입니다.

현행 문서는 삭제된 문서를 링크하지 않고 식별자와 현행 소유자로만 인용합니다. 어떤 현행 규칙도 삭제된 본문이나 은퇴 행, Git 이력을 읽어야만 이해할 수 있는 형태로 남겨 두지 않습니다. 이 저장소의 첫 은퇴 문서는 2026-12-16의 `SPEC-0002`입니다.

##### Architecture promotion

아직 구현되지 않은 설계는 이를 구현할 Spec 패키지의 `design.md`에 둡니다. `docs/00.workspace/02.architecture/`에는 현재 구현된 구조만 유지합니다. 설계의 구현 여부는 문서 상태가 아니라 실제 코드와 설정이 증명합니다.

운영자는 Plan 승인 전에 Spec과 함께 `design.md`를 승인합니다. 미승인 설계에 대해 어떤 Task도 시작하지 않습니다. 패키지 종료 전에 구현 결과를 기준선으로 승격하며, `design.md` 자체는 승인된 모습 그대로 두었다가 패키지 은퇴와 함께 제거합니다.

- 부분 구현된 설계는 구현된 부분만 승격합니다. 패키지 종료 전에 Spec에서 미구현 기준을 제거하고 재승인을 받으며, 그 기준만 담당하던 Task는 취소합니다(이전할 기준 없음). 계속 추진할 부분은 이를 구현할 후속 패키지의 `design.md`(없으면 `draft`로 개설)로 옮기고 나머지는 철회합니다.
- 여러 Spec이 하나의 설계를 공유할 수 있습니다. 설계 파일은 첫 Spec 패키지에 두고 후속 Spec들은 ID로 인용하며, 첫 패키지는 그 설계를 사용하는 마지막 패키지와 함께 또는 그 이후에 삭제합니다. 설계가 재승인되는 동안 이를 참조하는 모든 진행 중 Spec은 대기합니다. 첫 패키지가 완료된 뒤 후속 Spec이 설계를 수정해야 하면 자신의 `design.md`에 변경된 설계를 작성하고 그 뒤의 Spec은 새 ID를 인용합니다.
- 철회된 설계는 승격하지 않습니다. 다시 제안될 가능성이 높은 선택지만 기준선 기술서의 기각 대안으로 남깁니다.
- Spec 패키지가 없는 작업에서는 PR 본문이 Promotion Map과 승격 영수증의 역할을 대신합니다.

사이트 아키텍처는 워크스페이스 아키텍처와 분리된 자체 기준선 기술서(`WS-AD-####`)를 가집니다. 한 문서가 읽기 어려울 만큼 커지면 구성 요소별로 분할하고 전체 지도를 안내하는 문서 하나를 유지합니다.

| 설계 내용                                                                                                  | 승격 위치                                                                                                                 |
| :--------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------ |
| 구성 요소, 경계, 의존성, 주요 흐름                                                                         | 기준선 기술서(`WS-AD-####`)                                                                                               |
| 불변식, 신뢰 경계, 외부 서비스 실패·거부 시 동작, 원천 저장소, 수용된 위험, 이전 설계 흔적을 제거하는 코드 | 기준선 기술서(`WS-AD-####`)                                                                                               |
| 품질 목표                                                                                                  | 목표 자체는 Requirement로, 구조가 이를 충족하는 방식은 기준선 기술서의 품질 절로 승격                                     |
| 라이선스·호스트·예산 등의 제약 및 각 영역 소유자·운영자                                                    | 기준선 기술서의 적용 범위와 전제 조건                                                                                     |
| 운영자나 다수 파일이 상시 준수하는 규칙                                                                    | 해당 통제를 소유하는 정책(Stage 05 또는 `docs/00.workspace/`), 사유와 기각 대안 포함                                      |
| 그 밖에 현행 효력을 가진 결정                                                                              | 아래 기준에 따라 기준선 기술서의 결정 행 또는 `WS-ADR-####`                                                               |
| 이 구조가 충족하는 요구사항                                                                                | 기준선 기술서 적용 범위의 요구사항 ID 목록                                                                                |
| 운영 절차, 검사 명령, 설정값                                                                               | Stage 05 문서 또는 실제 실행되는 설정 파일                                                                                |
| 보장되는 동작, 인터페이스, 데이터·콘텐츠 형식                                                              | Requirement 또는 계약 파일(`PRODUCT.md`, `DESIGN.md`, `config/{site,taxonomy,schemas}/`), 필요한 경우 타 저장소 계약 포함 |
| 의도적으로 꺼 둔 기능                                                                                      | 해당 결정 행(활성화 조건 명시)                                                                                            |
| 요구사항 매핑표, 리뷰 이력, 작업 기록, 대체된 옛 본문                                                      | 승격하지 않음; Git 이력에만 보존                                                                                          |

설계 결정은 아래 목록에서 가장 먼저 해당하는 위치에 기록합니다:

1. 그 통제를 소유하는 정책(사유와 기각 대안 포함).
2. 되돌리기 어렵거나, 여러 구성 요소를 묶거나, 신뢰 경계를 보호하거나, 서로 의존하는 부분을 가지는 결정은 `WS-ADR-####`.
3. 그 밖의 결정은 기준선 기술서의 `현행 결정(Decisions in force)` 표 한 행(선택, 사유, 기각 대안, 재검토 시점).

서술은 아래 세 질문에 모두 `예`일 때만 승격하며, 기각 대안은 뒤의 두 질문만 충족하면 됩니다:

1. 실제 구현과 일치하는가? (코드의 예외는 원칙과 함께 이동합니다.)
2. 후속 변경에 제약을 주거나, 이를 모르는 작성자가 잘못된 변경을 할 위험이 있는가?
3. 현행 문서에 아직 없는 내용인가?

승격 순서는 고정입니다:

1. 위 표를 사용해 설계의 모든 구성 요소와 결정을 `plan.md`의 Promotion Map에 나열합니다.
2. 각 서술을 실제 구현과 대조하고, 불일치가 있으면 어느 쪽이 맞는지 먼저 확정합니다.
3. 수용 문서의 쓰기 권한이 있는 Role이 대상 문서의 형식에 맞춰 새로 작성합니다. 신규 `WS-ADR-####`은 `draft`로 커밋한 뒤 PR 병합 전 운영자 지시에 따라 후속 커밋에서 `active`로 전환합니다.
4. 모든 소비자(문서, 코드·주석, 테스트, 설정, 경로 목록, 특히 설계를 읽는 검증기)의 참조를 새 위치로 고칩니다. 닫힌 Spec·Task, 사고 기록, `CHANGELOG.md` 본문은 유지하되 링크만 ID 또는 현행 경로로 바꿉니다.
5. 새 본문을 쓰지 않은 검토자가 원래 설계와 대조 검토합니다.
6. 설계 커밋, 새 문서 목록, 승격하지 않은 항목과 사유를 승격 영수증에 기록합니다.

원칙적으로 하나의 PR에 모두 담습니다. 소비자 변경이 너무 커서 한 PR에 담기 어려울 때만 ① 의미 이동 → ② 소비자 재연결 → ③ 영수증 기록 순으로 분할합니다.

#### 예외 처리 및 만료 규칙

이 저장소는 아카이브 단계를 두지 않습니다. 삭제된 본문은 Git 이력에만 남으며, 이는 출처 추적과 최선 노력 복구 수단이지 규칙 원본이 아닙니다. 일회성 `.workspace/` 자료는 해당 작업이 끝나면 삭제합니다.

## 적용과 확인

### 적용 방법

1. 거버넌스 문서를 생성·수정·상태 전이·은퇴하기 전에 `docs/99.templates/registry.json`에서 대상 프로필을 확인합니다.
2. 상태 전이 시 `version`, `updated`, 해당 단계 `README.md`를 같은 변경에서 갱신합니다.
3. 커밋 전에 아래 검증 명령을 실행합니다.

### 확인 기준

```bash
node scripts/validation/audit-lifecycle-transitions.mjs --staged
node scripts/validation/audit-metadata-revision.mjs
node scripts/validation/audit-package-coherence.mjs --check
node scripts/validation/validate-document-profiles.mjs --check
```

## 관계와 출처

### 관련 문서

- `requires`: [문서 거버넌스 정책](0003-documentation.md) — 식별자와 단계 소유권 소유.
- `requires`: [SDLC](0001-sdlc.md) — 단계 게이트, 승격 영수증, 취소 결정 규칙 소유.
- `requires`: [문서 레지스트리](../../99.templates/registry.json) — 프로필 형식과 수명주기 그래프의 기계 판독 원본.
- `related`: [레지스트리 기반 문서 거버넌스 아키텍처](../02.architecture/01.descriptions/0003-document-governance-and-registry.md) — Stage 99 검증·은퇴 파이프라인 구성 요소도.
- `related`: [아카이브 없는 단일 형식 레지스트리 문서 거버넌스 결정](../02.architecture/02.decisions/0002-registry-enforced-governance-without-archive.md) — 단일 형식 및 Git 이력 전용 은퇴 결정 기록.

### 외부 근거

이 저장소 계약을 대체하는 외부 수명주기 표준은 없으며, 상태 머신은 `scripts/validation/` 검증기로 강제합니다.
