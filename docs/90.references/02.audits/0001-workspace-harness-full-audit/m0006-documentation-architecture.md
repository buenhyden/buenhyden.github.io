---
title: "문서화 아키텍처 전면 감사 (문서화 #1~#18)"
version: "0.1.0"
type: "reference/audit"
status: "draft"
owner: "doc-governor"
updated: "2027-01-01"
artifact_id: "AUD-0001-m0006"
layer: "references"
scope:
  subject: "workspace"
  layer: "workspace"
---

# 문서화 아키텍처 전면 감사 (문서화 #1~#18)

## 문서 개요

### 목적과 독자

문서화 영역 18개 전 항목(Stage 99 템플릿 거버넌스·표준 형식·중복 섹션 금지, Lifecycle·Status·Archive·Header·작성 언어·작성 규칙, 원자적 Task, `docs/` 전체 구조 및 `docs/00.workspace/` 하위 구성, `docs/02.architecture` 폐지 확정 및 `03.specs/*/design.md` 이관, 임시 파일/폴더 거버넌스, 파일명·참조/링크 규칙, 다이어그램 경로·섹션 통일, 기존 문서 전수 최신화)을 감사한 증거입니다. 독자는 운영자, `doc-governor`, `info-architect`, `tech-reviewer`입니다.

### 책임과 적용 범위

대상은 `docs/**`, `docs/99.templates/**`, `scripts/lib/docs/**`, `scripts/validation/{validate-document-profiles.mjs,validate-cross-links.mjs,validate-document-diagrams.mjs,validate-document-index-parity.mjs,audit-lifecycle-transitions.mjs,audit-metadata-revision.mjs}`입니다.

## 내용 계약

### 입력과 전제

- 기준 커밋: `dev` `a278608f89`(PR #386 `SPEC-0016` 반영 완료) 및 `feat/windows-portability-and-policy-sync` `7940313`.
- 검증 도구: `validate-document-profiles.mjs` (`targets=258`, `findings=0`), `validate-cross-links.mjs`, `validate-document-diagrams.mjs`, `audit-lifecycle-transitions.mjs`.

### 본문과 규칙

#### Subject

문서화 #1~#18 전 항목의 충족 현황, 공통 표준 스키마와의 구조적 차이점(허브 조율 필요 항목 포함), 즉시 수정 대상.

#### Read Coverage

- 읽은 파일: `docs/99.templates/{registry.json,README.md,02.templates/README.md}`, `docs/99.templates/02.templates/00.workspace/ws-*.template.md`, `docs/99.templates/02.templates/03.specs/{spec,design,plan,task}.template.md`, `docs/00.workspace/03.process/{0002-document-lifecycle.md,0003-documentation.md}`, `scripts/lib/docs/{document-language.mjs,history-citations.mjs,common-document-contract.mjs}`, `tests/unit/{document-language.unit.test.ts,document-history.unit.test.ts,lifecycle-steps.unit.test.ts}`.
- 미관측 한계: `SPEC-0016`의 운영자 기준 수용(`accepted`)은 아직 미결 상태이며 본 감사는 문서를 소급 번역하지 않는 원칙(R2)을 따릅니다.

#### Findings

##### Evidence

| Finding ID | Requirement                                                                   | Evidence                                                                                                                                                                                                                                                                                                                               | Classification                  | Action                                                                                                                                                                                                                                       | Owner          | Acceptance                                                                |
| ---------- | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- | ------------------------------------------------------------------------- |
| DOC-01     | 문서화 #1, #2, #15 `docs/99.templates` 거버넌스·표준 공통 형식·중복 섹션 금지 | `SPEC-0016`(PR #386, `5339b17763`)으로 42개 템플릿 단일 공통 외피(`문서 개요`/`내용 계약`/`적용과 확인`/`관계와 출처`)와 `envelopeSections` 중복 섹션 자동 제거(`governance-contract.unit.test.ts`)가 이미 구현됨. `antigravity-rule.template.md`도 신규 등록(`7940313`)                                                               | Met                             | Stage 00 정책 템플릿 4종의 작성 안내 주석만 D2-A 한글(`작성 안내:`)로 정렬                                                                                                                                                                   | `doc-governor` | `document-language.unit.test.ts` 및 `validate:docs` PASS                  |
| DOC-02     | 문서화 #3, #4, #7 Lifecycle·Status·Archive                                    | `registry.json`에 프로필별 상태 전이 그래프와 `audit-lifecycle-transitions.mjs`(병합 이력 퇴역 상태 브리지 수정 `bc0ff5e` 포함)가 구현됨. 단, 본 저장소는 `WS-ADR-0002`에 따라 `docs/98.archive/`를 두지 않고 `git-history-only` + 각 README `Retired Documents` 표(`history-citations.mjs`, `document-history.unit.test.ts`)로 운영함 | Compliant (Architectural Delta) | 허브에 `git-history-only` (`WS-ADR-0002`) 예외 보존을 보고하고, `WS-PRC-0006` 은퇴 시 `03.process/README.md`의 `Retired Documents`와 `history-citations.mjs`에 정식 등록                                                                     | `doc-governor` | `document-history.unit.test.ts` 및 `audit-lifecycle-transitions.mjs` PASS |
| DOC-03     | 문서화 #5 원자적 Task 구동 설정                                               | `task.template.md`에 Execution Items/Evidence/Acceptance 표가 존재하나, 원자적 8대 필드(`Risk Tier`, `Depends On`, `Design Ref`, `Context Inputs`, `Allowed Touch Paths`, `Deterministic Verify Command`, `Done Criteria`) 검증 린터가 아직 미연동                                                                                     | Gap                             | 공통 표준 동기화 시 `task.template.md` 및 Node 원자성 린터에 8대 필드 반영                                                                                                                                                                   | `doc-governor` | 원자 Task 검증 단위 테스트 PASS                                           |
| DOC-04     | 문서화 #6, #14, #16 `docs/` 전체 구조 및 `docs/00.workspace/` 하위 폴더       | `docs/`는 6개 활성 단계(`00.workspace`, `01.requirements`, `03.specs`, `05.operations`, `90.references`, `99.templates`)로 정돈됨. 단, 공통 기준의 `00.workspace/{01.descriptions,02.decisions,03.diagrams}`가 본 저장소에서는 `00.workspace/02.architecture/{01.descriptions,02.decisions,03.diagrams}` 하위에 중첩되어 있음          | Structural Delta                | 본 저장소 기존 경로(`00.workspace/02.architecture/{01.descriptions,02.decisions,03.diagrams}`) 유지 또는 이관 여부를 허브와 조율(임의 파손 이관 금지)                                                                                        | `architect`    | `validate-document-index-parity.mjs` 전 5개 디렉터리 PASS                 |
| DOC-05     | 문서화 #17 `docs/02.architecture` 폐지 확정 및 `03.specs/*/design.md` 이관    | **완료(Met)**: PR #386(`5339b17763`)에서 `docs/02.architecture/` 폴더를 완전히 삭제하고 `design.template.md`(`SPEC-####-DESIGN-0001`) 및 `WS-ADR-0006`을 도입 완료. `spec.md`/`design.md`/`plan.md`/`tasks.md`의 역할 분리와 `DEC-####` 국소 결정·`WS-ADR-####` 승격 규칙이 `0002-document-lifecycle.md`에 반영됨                      | Met                             | 유지 및 `SPEC-0016` 최종 운영자 인수 시 은퇴 처리                                                                                                                                                                                            | `doc-governor` | `spec-design.unit.test.ts` 및 `audit-package-coherence.mjs` PASS          |
| DOC-06     | 문서화 #8, #9 문서 작성 언어 및 작성 규칙                                     | `document-language.mjs:8-9`가 `00.workspace/0[3-6].*` 정책을 `"en"`으로 분류해 사람 대상 정책 한글화(D2-A)와 상충. 현재 `0004-git.md`, `0001-maintenance.md`, `0002-quality.md`, `0003-documentation.md` 등이 영문 본문임                                                                                                              | Conflict                        | `document-language.mjs`, `0003-documentation.md`, `registry.json`(Stage 00 정책 `prose: "ko"`), 4종 정책 템플릿, `document-language.unit.test.ts`를 즉시 한글 기본으로 정렬하고 `0004-git.md`·`0001-maintenance.md`·`0002-quality.md` 최신화 | `doc-governor` | `document-language.unit.test.ts` 및 `validate:docs` PASS                  |
| DOC-07     | 문서화 #10 문서 Header 및 본문 Header 항목 통일                               | 본 저장소는 Stage 99 `registry.json` 기준 `title`, `version`, `type`, `status`, `owner`, `updated`, `artifact_id`, `scope`를 사용함(공통 표준 예시의 `doc_id`/`doc_type`/`last_updated`/`owners`/`related_docs`와 키 명칭 차이 존재)                                                                                                   | Schema Delta                    | `registry.json` 258개 문서와 검증기가 `artifact_id`/`type`/`updated`/`owner`에 결합되어 있으므로 허브에 스키마 매핑(별칭 또는 공통 코어 2차 동기화) 보고                                                                                     | `doc-governor` | 허브 스키마 합의 후 `validate:docs` PASS                                  |
| DOC-08     | 문서화 #11, #12, #13 임시 파일·파일명·참조/링크 규칙 및 기존 문서 수정        | 파일명 규칙(#12)과 4종 링크 방향 규칙(#13, `validate-cross-links.mjs`)이 코드로 강제됨. 단, `0006-git-workflow.md` 은퇴 시 7개 기존 문서 링크 전수 갱신 필요, 임시 폴더(`.workspace-tmp/`) 삭제 규칙(#11) 보강 필요                                                                                                                    | Partial                         | `0006-git-workflow.md` 참조 7개 문서 링크를 `0004-git.md`로 일괄 수정하고 `0001-maintenance.md`에 임시 폴더 삭제 규칙 반영                                                                                                                   | `doc-governor` | `validate-cross-links.mjs` 0 errors                                       |
| DOC-09     | 문서화 #18 다이어그램 경로 및 문서 내 섹션 통일                               | **완료(Met)**: `0003-documentation.md#diagram-rules`와 `validate-document-diagrams.mjs`가 전역 SVG 경로(`docs/00.workspace/02.architecture/03.diagrams/`), `DIAGRAM:START/END` Mermaid 주석 SHA-256(`data-mermaid`), `design.md` 인라인 Mermaid 규칙을 코드로 강제 중(10개 SVG 0 findings)                                             | Met                             | 현행 기계 검증 유지                                                                                                                                                                                                                          | `doc-governor` | `validate-document-diagrams.mjs` PASS                                     |

- 근거 시점: 2027-01-01, 브랜치 `feat/windows-portability-and-policy-sync` (`7940313`).

##### Conflicts and Gaps

1. **Stage 00 정책 언어 충돌 (`DOC-06`)**: `document-language.mjs`와 `0003-documentation.md`가 Stage 00 정책(`03.process`~`06.maintenance`)을 영어로 강제해 사람 대상 한글화 원칙과 충돌합니다. 본 브랜치에서 즉시 수정합니다.
2. **허브 공통 표준과의 3대 구조 차이 (`DOC-02`, `DOC-04`, `DOC-07`)**: ① `git-history-only` vs `98.archive`, ② `00.workspace/02.architecture/{01..03}` 중첩 vs 직계 배치, ③ `artifact_id`/`updated`/`owner` vs `doc_id`/`last_updated`/`owners` 헤더 키. 이 3건은 파손 방지를 위해 허브 감사 패킷에 명시해 공통 계약 매핑으로 조율합니다.

#### Actions

##### Owners

- `doc-governor`: `DOC-01`, `DOC-02`, `DOC-03`, `DOC-05`, `DOC-06`, `DOC-07`, `DOC-08`, `DOC-09`.
- `architect`: `DOC-04`.

##### Acceptance Conditions

- `npm run validate:docs`, `validate-cross-links.mjs`, `validate-document-diagrams.mjs`, 5개 `validate-document-index-parity.mjs`, `document-language.unit.test.ts`, `document-history.unit.test.ts` 전수 PASS.

## 적용과 확인

### 적용 방법

`DOC-01`, `DOC-02`(`WS-PRC-0006` 은퇴), `DOC-06`, `DOC-08`을 즉시 반영하고, 구조 차이 3건(`DOC-02` 아카이브, `DOC-04`, `DOC-07`)과 `DOC-03`은 허브 지시에 맞춰 후속 반영합니다.

### 확인 기준

```bash
npm run validate:docs
node scripts/validation/validate-cross-links.mjs
node scripts/validation/validate-document-diagrams.mjs
npm run test:unit
```

## 관계와 출처

### 관련 문서

- `requires`: [AUD-0001 묶음 안내](./README.md) — 감사 묶음 구조.
- `related`: [문서 정책](../../../00.workspace/03.process/0003-documentation.md) — 문서 언어·링크·다이어그램 기준.
- `related`: [Stage 99 템플릿 안내](../../../99.templates/README.md) — 레지스트리·프로필·템플릿 권위.

### 외부 근거

- [Diátaxis Documentation Framework](https://diataxis.fr/) — 문서 목적별 구조 분리 기준.
- [arc42 Architecture Template](https://arc42.org/) — 구조 설명 기준.
- [Architecture Decision Records (ADR)](https://adr.github.io/) — 의사결정 기록 기준.
