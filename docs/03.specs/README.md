---
title: "명세 패키지 색인"
version: "2.4.1"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-21"
layer: "specs"
---

# 명세 패키지 색인

## Responsibility

### Purpose

사이트 변경(기능 추가와 재설계)의 현재 계약을 찾는 Stage 03 진입점입니다. 패키지 폴더에서 `spec.md`, `plan.md`, Task를 찾습니다.
정확한 형식은 [Registry](../99.templates/registry.json), 작업 흐름은 [SDLC](../00.workspace/03.process/0001-sdlc.md),
완료와 종료는 [수명주기 정책](../00.workspace/03.process/0002-document-lifecycle.md)이 소유합니다.
독자는 변경 계약을 확인하려는 사람과 `architect`, `qa-engineer`, `doc-governor` 역할입니다.

### Excluded Responsibilities

이 경로의 문서와 직접 자식을 안내합니다. 발행 PR은 SDLC 변경이 아니므로 이 단계에 패키지를 만들지 않습니다.
Task가 유일한 실행 기록이며 이 색인은 실행 상태를 복사하지 않습니다.

## Current Contents

### Paths

진행 중인 패키지는 없습니다.

Completed Packages Awaiting Retirement:

| Path                                                           | Purpose                                                                |
| :------------------------------------------------------------- | :--------------------------------------------------------------------- |
| [0003-renewed-editorial-blog/](./0003-renewed-editorial-blog/) | SPEC-0003 — 독립 이중 언어 에디토리얼 블로그 리뉴얼 및 거버넌스 최신화 |

Retired Documents:

| Identifier | Established                                                                                                                                                            | Current owner                                                                                                                                                                                                |
| :--------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SPEC-0001  | Separation of the business site and `api/` Worker out of this repository into `hy-business.web`; completed and superseded by the standalone blog renewal on 2026-12-18 | `scripts/validation/validate-repository-boundary.mjs`, [WS-PRJ-0001](../00.workspace/01.project/0001-workspace.md), [PRODUCT.md](../../PRODUCT.md), and [SPEC-0003](./0003-renewed-editorial-blog/)          |
| SPEC-0002  | The document gate in pull request CI and the move of the site's product documents into this repository; completed and retired on 2026-12-16                            | `.github/workflows/ci.yml` job Document & Boundary Gate with the [quality policy](../00.workspace/04.quality/0002-quality.md); REQ-0006, PROD-AD-0006, PROD-ADR-0006, PROD-ADR-0067, PROD-ADR-0081, RUN-0003 |

### Owners

패키지는 `spec.md`, `plan.md`, `01.tasks/` 구성원으로 이루어집니다. Spec과 Plan의 상태는 승인과 유효성만 나타내고,
진행, 차단, 완료는 Task에서 읽습니다.

- [문서 정책](../00.workspace/03.process/0003-documentation.md)
- [SDLC](../00.workspace/03.process/0001-sdlc.md)
- [수명주기 정책](../00.workspace/03.process/0002-document-lifecycle.md)
- [품질 정책](../00.workspace/04.quality/0002-quality.md)
- [명세 템플릿](../99.templates/02.templates/03.specs/spec.template.md)

## Usage

### Entry Points

How to Work in This Area:

관찰 가능한 동작과 수용 기준은 Spec, 실행 순서, 위험, 복구, 검사는 Plan, 실제 실행과 증거는 Task에 씁니다.
재설계는 검증할 수 있는 크기의 패키지로 나누고 각 Spec이 바꾸는 `DESIGN.md` 절과 브라우저 검사를 적습니다.

- [요구사항](../01.requirements/README.md)
- [아키텍처](../02.architecture/README.md)
- [검증 실행 절차](../00.workspace/04.quality/0001-validation.md)

### Checks

```bash
node scripts/validation/audit-package-coherence.mjs --check
node scripts/validation/validate-document-index-parity.mjs --spec-directory docs/03.specs
```
