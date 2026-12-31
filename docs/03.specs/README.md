---
title: "명세 패키지 색인"
version: "2.27.0"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-31"
layer: "specs"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 명세 패키지 색인

## 문서 개요

### 목적과 독자

사이트 변경(기능 추가와 재설계)의 현재 계약을 찾는 Stage 03 진입점입니다. 패키지 폴더에서 `spec.md`, `plan.md`, Task를 찾습니다.
정확한 형식은 [Registry](../99.templates/registry.json), 작업 흐름은 [SDLC](../00.workspace/03.process/0001-sdlc.md),
완료와 종료는 [수명주기 정책](../00.workspace/03.process/0002-document-lifecycle.md)이 소유합니다.
독자는 변경 계약을 확인하려는 사람과 `architect`, `qa-engineer`, `doc-governor` 역할입니다.

### 책임과 적용 범위

이 경로의 문서와 직접 자식을 안내합니다. 발행 PR은 SDLC 변경이 아니므로 이 단계에 패키지를 만들지 않습니다.
Task가 유일한 실행 기록이며 이 색인은 실행 상태를 복사하지 않습니다.

## 내용 계약

### 입력과 전제

이 폴더의 현재 파일과 아래 Owners에 연결한 소유 문서가 기준입니다. 따로 준비할 것은 없습니다.

### 본문과 규칙

#### Current Contents

##### Paths

Active Packages:

| Path                                                                         | Purpose                                                                                           |
| :--------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------ |
| [0016-design-home-and-document-form/](./0016-design-home-and-document-form/) | SPEC-0016 — 구현 전 설계를 묶음의 design.md로 옮기고, 문서의 언어와 형식, 상태를 하나로 맞춥니다. |

Retired Documents:

| Identifier | Established                                                                                                                                                                                                                                      | Current Owner                                                                                                                                                                                                                                                                                           |
| :--------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| SPEC-0001  | Separation of the business site and `api/` Worker out of this repository into `hy-business.web`; completed and superseded by the standalone blog renewal on 2026-12-18                                                                           | `scripts/validation/validate-repository-boundary.mjs`, [WS-PRJ-0001](../00.workspace/01.project/0001-workspace.md), [PRODUCT.md](../../PRODUCT.md), and REQ-0006                                                                                                                                        |
| SPEC-0002  | The document gate in pull request CI and the move of the site's product documents into this repository; completed and retired on 2026-12-16                                                                                                      | `.github/workflows/ci.yml` job Document Governance Gate with the [quality policy](../00.workspace/04.quality/0002-quality.md); REQ-0006, WS-AD-0004, WS-AD-0005, WS-AD-0006, RUN-0003                                                                                                                   |
| SPEC-0003  | The standalone bilingual editorial blog: content and config contracts, Next.js static export with the shared design system, self-contained CI and Pages workflows, and governance aligned with them; completed and retired on 2026-12-21         | REQ-0006, WS-AD-0004, WS-AD-0005, WS-AD-0006 and RUN-0003; [WS-PRJ-0001](../00.workspace/01.project/0001-workspace.md) and the [quality policy](../00.workspace/04.quality/0002-quality.md)                                                                                                             |
| SPEC-0004  | The site's own interface parts replaced by design system components and tokens, with the package guard run by `npm run lint`; completed and retired on 2026-12-24                                                                                | [GDE-0001](../05.operations/01.guides/0001-design-system-usage.md) and [DESIGN.md](../../DESIGN.md)                                                                                                                                                                                                     |
| SPEC-0005  | Entry pages that serve their title and body in the static HTML, and the export audit that keeps it so; completed and retired on 2026-12-24                                                                                                       | [GDE-0002](../05.operations/01.guides/0002-web-implementation-and-content-pipeline.md) and `scripts/audit/verify-static-export.mjs`                                                                                                                                                                     |
| SPEC-0006  | Releases that start on `dev`: the version pull request opens there and one promotion deploys, tags and releases; completed and retired on 2026-12-24                                                                                             | [WS-PRC-0004](../00.workspace/03.process/0004-git.md), [WS-PRC-0006](../00.workspace/03.process/0006-git-workflow.md), [WS-QUA-0003](../00.workspace/04.quality/0003-approval.md) and `.github/workflows/release.yml`                                                                                   |
| SPEC-0007  | Labels, control names and reading times in the language of the page, with browser and unit tests that keep them so; completed and retired on 2026-12-24                                                                                          | [GDE-0001](../05.operations/01.guides/0001-design-system-usage.md), `tests/e2e/functional-and-a11y.spec.ts` and `src/i18n`                                                                                                                                                                              |
| SPEC-0008  | Updates of the operator's own packages without a waiting period, with a check of the published files before use; completed and retired on 2026-12-24                                                                                             | [WS-MNT-0001](../00.workspace/06.maintenance/0001-maintenance.md), [WS-PRC-0001](../00.workspace/03.process/0001-sdlc.md), the [quality policy](../00.workspace/04.quality/0002-quality.md) and [GDE-0001](../05.operations/01.guides/0001-design-system-usage.md)                                      |
| SPEC-0009  | Tasks that stop at `blocked` while an approved Spec or Plan waits for a new approval, and return to their earlier state; completed and retired on 2026-12-24                                                                                     | [WS-PRC-0002](../00.workspace/03.process/0002-document-lifecycle.md), the [Registry](../99.templates/registry.json), `scripts/lib/docs/task-execution-state.mjs` and `tests/unit/package-coherence.unit.test.ts`                                                                                        |
| SPEC-0010  | The story page in six scenes, the archive in pages and the series list under an entry; completed and retired on 2026-12-29                                                                                                                       | [DESIGN.md](../../DESIGN.md), [PRODUCT.md](../../PRODUCT.md) and [GDE-0001](../05.operations/01.guides/0001-design-system-usage.md)                                                                                                                                                                     |
| SPEC-0011  | The browser checks that a publication, promotion or Dependabot pull request runs, the checks before a deployment, and review records in pull request comments; completed and retired on 2026-12-29                                               | The [quality policy](../00.workspace/04.quality/0002-quality.md), [WS-QUA-0001](../00.workspace/04.quality/0001-validation.md), [WS-PRC-0006](../00.workspace/03.process/0006-git-workflow.md), [GDE-0003](../05.operations/01.guides/0003-code-review-and-pr-guide.md) and `.github/workflows/ci.yml`  |
| SPEC-0012  | The link to the story below the home cover and the story in the sitemap; completed and retired on 2026-12-29                                                                                                                                     | [DESIGN.md](../../DESIGN.md) and [PRODUCT.md](../../PRODUCT.md)                                                                                                                                                                                                                                         |
| SPEC-0013  | The layout of the home, career, archive, entry and profile pages; completed and retired on 2026-12-29                                                                                                                                            | REQ-0006, [DESIGN.md](../../DESIGN.md), [PRODUCT.md](../../PRODUCT.md) and [GDE-0002](../05.operations/01.guides/0002-web-implementation-and-content-pipeline.md)                                                                                                                                       |
| SPEC-0014  | The search of the site on the engine of the design system; completed and retired on 2026-12-29                                                                                                                                                   | REQ-0006, [PRODUCT.md](../../PRODUCT.md), [GDE-0002](../05.operations/01.guides/0002-web-implementation-and-content-pipeline.md) and `tests/contracts/site-search.contract.test.ts`                                                                                                                     |
| SPEC-0015  | The gaps that a reader of the work rules hit: who approves a document, which change needs a package, what an incident is, when a finished package is deleted, and a check that keeps retired numbers unused; completed and retired on 2026-12-31 | [WS-PRC-0001](../00.workspace/03.process/0001-sdlc.md), [WS-PRC-0002](../00.workspace/03.process/0002-document-lifecycle.md), [WS-QUA-0003](../00.workspace/04.quality/0003-approval.md), [Roles](../../.agents/roles/README.md) and RUN-0003 in the [runbooks](../05.operations/03.runbooks/README.md) |

##### Owners

패키지는 `spec.md`, 필요할 때의 `design.md`, `plan.md`, `01.tasks/`로 이루어집니다. Spec, 설계, Plan의 상태는 승인과 유효성만 나타내고,
진행, 차단, 완료는 Task에서 읽습니다.

- [문서 정책](../00.workspace/03.process/0003-documentation.md)
- [SDLC](../00.workspace/03.process/0001-sdlc.md)
- [수명주기 정책](../00.workspace/03.process/0002-document-lifecycle.md)
- [품질 정책](../00.workspace/04.quality/0002-quality.md)
- [명세 템플릿](../99.templates/02.templates/03.specs/spec.template.md)

## 적용과 확인

### 적용 방법

관찰 가능한 동작과 수용 기준은 Spec, 구조와 그 이유는 설계, 실행 순서, 위험, 복구, 검사는 Plan, 실제 실행과 증거는 Task에 씁니다.
재설계는 검증할 수 있는 크기의 패키지로 나누고 각 Spec이 바꾸는 `DESIGN.md` 절과 브라우저 검사를 적습니다.

- [요구사항](../01.requirements/README.md)
- [구조와 결정](../00.workspace/02.architecture/README.md)
- [검증 실행 절차](../00.workspace/04.quality/0001-validation.md)

### 확인 기준

```bash
node scripts/validation/audit-package-coherence.mjs --check
node scripts/validation/validate-document-index-parity.mjs --spec-directory docs/03.specs
```

## 관계와 출처

### 관련 문서

함께 읽을 문서는 위의 Owners와 적용 방법에서 연결합니다.

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
