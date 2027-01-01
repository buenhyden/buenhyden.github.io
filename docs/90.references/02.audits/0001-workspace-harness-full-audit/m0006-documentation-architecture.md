---
title: "문서화 아키텍처 전면 감사 (문서화 #1~#18)"
version: "0.2.3"
type: "reference/audit"
status: "draft"
owner: "doc-governor"
updated: "2027-01-02"
artifact_id: "AUD-0001-m0006"
layer: "references"
scope:
  subject: "workspace"
  layer: "workspace"
---

# 문서화 아키텍처 전면 감사 (문서화 #1~#18)

## 문서 개요

### 목적과 독자

문서화 영역 18개 전 항목(Stage 99 템플릿 거버넌스·표준 형식·중복 섹션 금지, Lifecycle·Status·Archive·Header·작성 언어·작성 규칙, 원자적 Task, `docs/` 전체 구조 및 `docs/00.workspace/` 하위 구성, `docs/02.architecture` 폐지 확정 및 `03.specs/*/design.md` 이관, 임시 파일/폴더 거버넌스, 파일명·참조/링크 규칙, 다이어그램 경로·섹션 통일, 기존 문서 전수 최신화)을 감사한 증거입니다. 독자는 운영자, `doc-governor`, `tech-reviewer`입니다.

### 책임과 적용 범위

대상은 `docs/**`, `docs/99.templates/**`, `scripts/lib/docs/**`, `scripts/validation/{validate-document-profiles.mjs,validate-cross-links.mjs,validate-document-diagrams.mjs,validate-document-index-parity.mjs,audit-lifecycle-transitions.mjs,audit-metadata-revision.mjs}`입니다.

## 내용 계약

### 입력과 전제

- 기준 커밋: 초기 기준선 `dev` `a278608f89`(PR #386 `SPEC-0016`) 및 `7940313`, 후속 갱신 `dev` `bfc9d57b91`(PR #388·#389·#390 반영) 및 `docs/stage00-d2a-korean-alignment`(병합 대기).
- 검증 도구: `validate-document-profiles.mjs` (초기 기준선 `targets=258`, PR #390 프루닝 후 현행 `targets=239`, `findings=0`), `validate-cross-links.mjs`, `validate-document-diagrams.mjs`, `audit-lifecycle-transitions.mjs`.

### 본문과 규칙

#### Subject

문서화 #1~#18 전 항목의 충족 현황, 일반 템플릿 스키마와의 구조적 차이점(운영자 조율 필요 항목 포함), 즉시 수정 대상.

#### Read Coverage

- 읽은 파일: `docs/99.templates/{registry.json,README.md,02.templates/README.md}`, `docs/99.templates/02.templates/00.workspace/ws-*.template.md`, `docs/99.templates/02.templates/03.specs/{spec,design,plan,task}.template.md`, `docs/00.workspace/03.process/{0002-document-lifecycle.md,0003-documentation.md}`, `scripts/lib/docs/{document-language.mjs,history-citations.mjs,common-document-contract.mjs}`, `tests/unit/{document-language.unit.test.ts,document-history.unit.test.ts,lifecycle-steps.unit.test.ts}`.
- 미관측 한계: `SPEC-0016`의 운영자 기준 수용(`accepted`)은 아직 미결 상태이며 본 감사는 완료된 과거 문서를 소급 번역하지 않는 원칙을 따릅니다.

#### Findings

##### Evidence

| Finding ID | Requirement                                                                   | Evidence                                                                                                                                                                                                                                                                                                                                                                     | Classification                          | Action                                                                                            | Owner          | Acceptance                                                                         |
| ---------- | ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------- | -------------- | ---------------------------------------------------------------------------------- |
| DOC-01     | 문서화 #1, #2, #15 `docs/99.templates` 거버넌스·표준 공통 형식·중복 섹션 금지 | `SPEC-0016`(PR #386, `5339b17763`)으로 42개 템플릿 단일 공통 외피(`문서 개요`/`내용 계약`/`적용과 확인`/`관계와 출처`)와 `envelopeSections` 중복 섹션 자동 제거(`governance-contract.unit.test.ts`)가 이미 구현됨. `antigravity-rule.template.md` 신규 등록(`7940313`) 및 Stage 00 정책 템플릿 4종 작성 안내 한글화 완료(`3ac1c9b`)                                          | Met                                     | Stage 99 템플릿 단일 외피 및 한글 작성 안내 유지                                                  | `doc-governor` | `document-language.unit.test.ts` 및 `validate:docs` PASS                           |
| DOC-02     | 문서화 #3, #4, #7 Lifecycle·Status·Archive                                    | `registry.json`에 프로필별 상태 전이 그래프와 `audit-lifecycle-transitions.mjs`(병합 이력 퇴역 상태 브리지 수정 `bc0ff5e` 포함)가 구현됨. 본 저장소는 `WS-ADR-0002`에 따라 `docs/98.archive/`를 두지 않고 `git-history-only` + 각 README `Retired Documents` 표(`history-citations.mjs`, `document-history.unit.test.ts`)로 운영하며 `WS-PRC-0006` 은퇴 등록 완료(`3ac1c9b`) | Compliant (Architectural Delta)         | `git-history-only` (`WS-ADR-0002`) 정책을 유지하고 은퇴 문서의 README 등록 및 ID 재사용 방지 유지 | `doc-governor` | `document-history.unit.test.ts` 및 `audit-lifecycle-transitions.mjs` PASS          |
| DOC-03     | 문서화 #5 원자적 Task 구동 설정                                               | `task.template.md`에 Execution Items/Evidence/Acceptance 표가 존재하나, 원자적 8대 필드(`Risk Tier`, `Depends On`, `Design Ref`, `Context Inputs`, `Allowed Touch Paths`, `Deterministic Verify Command`, `Done Criteria`) 검증 린터가 아직 미연동                                                                                                                           | Gap                                     | 후속 SDLC Spec·PR에서 `task.template.md` 및 Node 원자성 린터에 8대 필드 반영                      | `doc-governor` | 원자 Task 검증 단위 테스트 PASS                                                    |
| DOC-04     | 문서화 #6, #14, #16 `docs/` 전체 구조 및 `docs/00.workspace/` 하위 폴더       | `docs/`는 6개 활성 단계(`00.workspace`, `01.requirements`, `03.specs`, `05.operations`, `90.references`, `99.templates`)로 정돈됨. `00.workspace/02.architecture/{01.descriptions,02.decisions,03.diagrams}` 중첩 경로 유지 확정(운영자 결정; 최상위 `docs/02.architecture/`는 은퇴 유지)                                                                                    | Compliant (Approved Delta)              | 현행 `00.workspace/02.architecture/{01..03}` 구조 유지 및 5개 색인 패리티 검증                    | `architect`    | `validate-document-index-parity.mjs` 전 5개 디렉터리 PASS                          |
| DOC-05     | 문서화 #17 `docs/02.architecture` 폐지 확정 및 `03.specs/*/design.md` 이관    | **완료(Met)**: PR #386(`5339b17763`)에서 `docs/02.architecture/` 폴더를 완전히 삭제하고 `design.template.md`(`SPEC-####-DESIGN-0001`) 및 `WS-ADR-0006`을 도입 완료. `spec.md`/`design.md`/`plan.md`/`tasks.md`의 역할 분리와 `DEC-####` 국소 결정·`WS-ADR-####` 승격 규칙이 `0002-document-lifecycle.md`에 반영됨                                                            | Met                                     | 유지 및 `SPEC-0016` 최종 운영자 인수 시 은퇴 처리                                                 | `doc-governor` | `spec-design.unit.test.ts` 및 `audit-package-coherence.mjs` PASS                   |
| DOC-06     | 문서화 #8, #9 문서 작성 언어 및 작성 규칙                                     | PR #388(`3ac1c9b`)의 `document-language.mjs`·`registry.json`·`0004-git.md` 정렬 및 PR #389(`a141aa6887`)의 `0001-maintenance.md` 한글화에 이어 잔여 Stage 00 영문 본문 19건 전체 한글 정렬 반영(`docs/stage00-d2a-korean-alignment`, 병합 대기, 기존 영문 `#anchor` 및 `DIAGRAM:START/END` 보존)                                                                             | Resolved (PR #388+#389; 19건 병합 대기) | 사람 대상 Stage 00 전 문서 한국어 정본 및 AI 소비 표면 영어 정본 유지                             | `doc-governor` | `document-language.unit.test.ts`, `validate-cross-links.mjs`, `validate:docs` PASS |
| DOC-07     | 문서화 #10 문서 Header 및 본문 Header 항목 통일                               | Stage 99 `registry.json`의 `artifact_id`/`type`/`updated`/`owner` 핵심 키 보존 확정(운영자 결정; 향후 공통 스키마 호환 별칭과 병행 가능)                                                                                                                                                                                                                                     | Compliant (Approved Delta)              | 현행 Stage 99 키 유지 및 후속 공통 코어 동기화 시 8키 호환 별칭 연계 검토                         | `doc-governor` | `validate:docs` PASS                                                               |
| DOC-08     | 문서화 #11, #12, #13 임시 파일·파일명·참조/링크 규칙 및 기존 문서 수정        | 파일명 규칙(#12), 4종 링크 방향 규칙(#13), `0006-git-workflow.md` 은퇴 및 참조 문서 7건 갱신(PR #388 `3ac1c9b`), `0001-maintenance.md` 임시 폴더(`.workspace-tmp/`) 완전 삭제 규칙 반영(PR #389 `a141aa6887`) 모두 완료                                                                                                                                                      | Resolved (PR #388 + PR #389)            | `validate-cross-links.mjs` 및 세션 종료 임시 폴더 0건 유지                                        | `doc-governor` | `validate-cross-links.mjs` 0 errors                                                |
| DOC-09     | 문서화 #18 다이어그램 경로 및 문서 내 섹션 통일                               | **완료(Met)**: `0003-documentation.md#diagram-rules`와 `validate-document-diagrams.mjs`가 전역 SVG 경로(`docs/00.workspace/02.architecture/03.diagrams/`), `DIAGRAM:START/END` Mermaid 주석 SHA-256(`data-mermaid`), `design.md` 인라인 Mermaid 규칙을 코드로 강제 중(10개 SVG 0 findings)                                                                                   | Met                                     | 현행 기계 검증 유지                                                                               | `doc-governor` | `validate-document-diagrams.mjs` PASS                                              |

- 근거 시점: 초기 기준선 2027-01-01(`feat/windows-portability-and-policy-sync` `3ac1c9b`), `DOC-08` 해소 2027-01-01(PR #389 `a141aa6887`), `DOC-04`/`DOC-06`/`DOC-07` 확정·갱신 2027-01-02(`docs/stage00-d2a-korean-alignment`).

##### Conflicts and Gaps

1. **Stage 00 전 문서 한글 정렬 (`DOC-06`)**: PR #388·#389 병합 완료분에 이어 잔여 Stage 00 영문 본문 19건 전체를 한국어로 정렬해 `docs/stage00-d2a-korean-alignment` 브랜치에 반영했습니다(병합 대기).
2. **3대 구조 차이 현행 유지 확정 (`DOC-02`, `DOC-04`, `DOC-07`)**: ① `git-history-only`(`WS-ADR-0002`, `98.archive/` 미생성), ② `00.workspace/02.architecture/{01..03}` 중첩 유지, ③ Stage 99 `artifact_id`/`type`/`updated`/`owner` 키 보존이 모두 승인·확정되었습니다.

#### Actions

##### Owners

- `doc-governor`: `DOC-01`, `DOC-02`, `DOC-03`, `DOC-05`, `DOC-06`, `DOC-07`, `DOC-08`, `DOC-09`.
- `architect`: `DOC-04`.

##### Acceptance Conditions

- `npm run validate:docs`, `validate-cross-links.mjs`, `validate-document-diagrams.mjs`, 5개 `validate-document-index-parity.mjs`, `document-language.unit.test.ts`, `document-history.unit.test.ts` 전수 PASS.

## 적용과 확인

### 적용 방법

`DOC-01`, `DOC-02`, `DOC-04`, `DOC-05`, `DOC-07`, `DOC-08`, `DOC-09`는 병합 완료 또는 현행 유지 확정되었으며, `DOC-06`의 잔여 Stage 00 19건 한글 정렬은 `docs/stage00-d2a-korean-alignment` 브랜치에 반영했습니다(병합 대기). `DOC-03`(원자적 Task 8대 필드 린터)은 후속 공통 표준 동기화 PR에서 반영합니다.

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
