---
title: "워크스페이스 제어 평면 및 저장소 토폴로지 아키텍처"
version: "1.2.1"
type: "governance/workspace-architecture-description"
status: "active"
owner: "architect"
updated: "2027-01-02"
artifact_id: "WS-AD-0001"
layer: "architecture"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator approval for workspace architecture baseline in PR #324 (2026-12-30)"
---

# 워크스페이스 제어 평면 및 저장소 토폴로지 아키텍처

## 문서 개요

### 목적과 독자

이 기술서는 `buenhyden.github.io` 워크스페이스의 상시 제어 평면 구조(6계층 소유 모델, 저장소 루트 토폴로지, 이중 변경 인입 레인, 공개 경계)를 정의합니다. 워크스페이스 정책, 저장소 루트, 배포 경계를 변경하는 유지보수자, 아키텍트, `doc-governor`, 에이전트를 대상으로 합니다.

### 책임과 적용 범위

이 문서는 `docs/00.workspace/`, 작업 루트, 인입 레인에 걸친 저장소 제어 평면의 상시 구조 관점을 소유합니다. 제품 애플리케이션 라우트와 UI 렌더링은 `WS-AD-0005`, [`PRODUCT.md`](../../../../PRODUCT.md), [`DESIGN.md`](../../../../DESIGN.md)가 소유하며, 규범적 정책 규칙은 Stage 00과 `.agents/governance/`의 각 소유 문서에 유지합니다.

## 내용 계약

### 입력과 전제

- 저장소 목적과 루트 소유권은 [워크스페이스 목적 및 경계 정책](../../01.project/0001-workspace.md)이 정의합니다.
- 계층화된 권한 사슬과 ADR 판단 기준은 [에이전트 거버넌스 아키텍처 정책](../../03.process/0005-architecture.md)이 정의합니다.
- 작업 루트 진입 바인딩은 [런타임 진입 심 계약](../../../../.agents/governance/runtime-entry.md)이 정의합니다.

### 본문과 규칙

#### 이해관계자와 관심사

| 이해관계자              | 주요 관심사                                                              | 제어 평면 표면                                            |
| :---------------------- | :----------------------------------------------------------------------- | :-------------------------------------------------------- |
| 저장소 운영자           | 안전한 공개 배포, 병합·릴리스·시크릿에 대한 명시적 승인, 비공개 유출 0건 | `docs/00.workspace/`, 브랜치 보호, PR 병합·릴리스 UI      |
| 사이트 구현자 및 QA     | 명확한 루트 경계, 예측 가능한 SDLC 게이트, 저소음 빠른 피드백            | `src/`, `config/`, `scripts/`, `tests/`, `docs/03.specs/` |
| 콘텐츠 및 발행 검토자   | 사이트 코드와 `blog-data` 발행본의 엄격한 분리, 스키마 안전성            | `content/`, `public/images/content/`, `config/taxonomy/`  |
| 거버넌스 및 런타임 소유 | 계층별 단일 원본(SSOT), 재현 가능한 투영, 결정론적 검증기                | `docs/99.templates/`, `.agents/`, `scripts/validation/`   |

#### 제어 평면 및 시스템 경계

워크스페이스는 동일한 규칙이 두 계층에 중복 작성되지 않도록 의미 소유권을 6개 계층(`W / P / R / A / I / T`)으로 분리합니다:

| 계층                   | 책임                                                  | 정본 루트                                                                 |
| :--------------------- | :---------------------------------------------------- | :------------------------------------------------------------------------ |
| `W` Workspace          | 공통 업무 정책, 용어집, 워크스페이스 아키텍처         | `docs/00.workspace/`                                                      |
| `P` Current Product    | 지속적 사이트 요구사항, 운영 문서, 제품·디자인 명세   | `docs/01.requirements/`, `docs/05.operations/`, `PRODUCT.md`, `DESIGN.md` |
| `R` Request and Change | 진행 중 변경 계약, 계획, Task, 미구현 설계            | `docs/03.specs/`                                                          |
| `A` Actor and Runtime  | 에이전트 진입점, Role, Skill, 프롬프트, 공급자 어댑터 | `.agents/`, `.claude/`, `.codex/`                                         |
| `I` Enforcement        | 정적 검증기, 훅, 테스트, GitHub Actions CI/CD         | `scripts/`, `tests/`, `.husky/`, `.github/`                               |
| `T` Document Form      | 문서 프로필, 스키마, 템플릿, 안정 식별자 규칙         | `docs/99.templates/`                                                      |

워크스페이스는 엄격히 분리된 두 개의 인입 레인을 수용하며, 외부 비공개 제품(`hy-business.web`의 `business-content/`, `config/business/`, `api/` 등)은 `validate-repository-boundary.mjs`로 차단합니다.

#### 구성 요소와 인터페이스

| 최상위 루트                       | 워크스페이스 토폴로지 내 역할                                                                   | 소유 진입점 / 인터페이스                           |
| :-------------------------------- | :---------------------------------------------------------------------------------------------- | :------------------------------------------------- |
| `src/`                            | Next.js App Router 정적 사이트 애플리케이션 및 `src/app/design-system.txt` 생성 스타일시트 목록 | `src/AGENTS.md` + `CLAUDE.md` 심                   |
| `config/`                         | 타입화된 사이트 설정(`site/`), 분류·DRP(`taxonomy/`), JSON 스키마(`schemas/`), 템플릿           | 루트 `AGENTS.md`; `validate:config-contracts` 검증 |
| `content/`                        | 게시된 한·영 Markdown 코퍼스(`entries/`, `topics/`, `series/`, `pages/`); `AGENTS.md` 미배치    | `.agents/governance/scopes.md`의 발행 검토 Role    |
| `public/`                         | 공개 정적 자산(`images/`, `root-files/`, 생성된 검색·RSS·사이트맵 출력)                         | 루트 `AGENTS.md`; `verify:export` 감사             |
| `scripts/`                        | 빌드 전 미디어·SEO·검색 생성기, 내보내기 감사, 거버넌스 검증기, 훅 런타임, 투영 생성기          | `scripts/AGENTS.md` + `CLAUDE.md` 심               |
| `tests/`                          | 계약, 단위, 통합, Playwright 정적 내보내기 E2E 테스트 스위트                                    | `tests/AGENTS.md` + `CLAUDE.md` 심                 |
| `docs/`                           | 거버넌스 정책(00), 제품 요구사항(01), 설계 포함 Spec(03), 운영(05), 참조(90), 형식(99)          | `docs/AGENTS.md` + 단계별 `AGENTS.md`/`CLAUDE.md`  |
| `.agents/`, `.claude/`, `.codex/` | 정본 에이전트 권한 코어 및 얇은 네이티브 공급자 투영                                            | 루트 `AGENTS.md`, `CLAUDE.md`, `.agents/README.md` |
| `.github/`, `.husky/`             | 계층화 CI, Pages 배포, Release Please, 로컬 Git 위생 훅                                         | `WS-PRC-0004`, `WS-QUA-0002`                       |
| `.workspace/` (Git 무시)          | 비추적 로컬 스크래치 영역; 권한 부여 불가, Task 증거 및 시크릿 저장 금지                        | `WS-PRJ-0001`, `WS-MNT-0001`                       |

전용 `AGENTS.md`와 `@AGENTS.md` `CLAUDE.md` 심을 두는 작업 루트는 `src/`, `scripts/`, `tests/`, `docs/`, 그리고 문서 단계 `01.requirements`, `03.specs`, `05.operations`, `90.references`, `99.templates`입니다. `content/`는 사이트 빌드가 내부 Markdown 파일을 게시 콘텐츠로 읽어 들이므로 의도적으로 `AGENTS.md`를 두지 않습니다.

#### 실행·수명주기 관점

1. **인입 분류(Intake classification)**: 편집 시작 전에 모든 요청을 사이트 변경 SDLC 레인 또는 발행 PR 레인으로 분류합니다.
2. **범위 제한 실행(Scoped execution)**: 사이트 변경은 배타적 쓰기 소유권과 Task 기록 증거를 갖춘 `WS-PRC-0001`을 따릅니다. 발행 PR은 Spec 패키지 없이 읽기 전용 검토(`publication-reviewer`, `content-package-auditor`, `public-boundary-guard`)로 진입합니다.
3. **경계 강제(Boundary enforcement)**: 로컬 훅은 staged 위생을, PR CI는 경로 경계와 계약을 검증하며, `pages-build-deploy.yml`은 GitHub Pages 배포 전에 `./out/`을 재빌드하고 감사합니다.
4. **종료 정리(End-of-run cleanup)**: 실행 종료 시 일회성 `.workspace/` 임시 산출물을 제거하며, 은퇴한 Spec 패키지는 지속적 의미를 `W`/`P`/`T` 소유자로 승격한 뒤 삭제합니다.

두 레인은 운영자의 병합 지점에서만 만납니다. 통합 검사에 실패한 변경은 작성자에게 돌아가고, 다른 경로가 섞인 발행 PR은 분리를 요구하며, 릴리스 검사나 검토에 실패한 PR은 병합되지 않습니다.

<!-- DIAGRAM:START id="workspace-intake-lanes" type="process"
mermaid:
flowchart LR
  site["Site change<br/>feature/* branch"] ==> integration["Integration checks<br/>ci"]
  integration -.->|FAIL| site
  integration ==> dev["dev<br/>integration branch"]
  dev ==> release["Release checks<br/>ci, validate"]
  release ==> merge["Operator merge<br/>approved commit"]
  post["Publication PR<br/>publication/* branch"] ==> paths["Path check<br/>content paths only"]
  paths -.->|OTHER PATHS| post
  paths ==> review["Read-only review<br/>roles, boundary CI"]
  review ==> merge
  merge ==> main["main<br/>deployed branch"]
-->

![A site change passes the integration checks into dev and the release checks; a publication pull request passes the path check and a read-only review; the operator merges both into main](../03.diagrams/workspace-intake-lanes.svg)

<!-- DIAGRAM:END -->

다이어그램 검토 메모: `WS-PRJ-0001`, `WS-PRC-0004`, `WS-QUA-0002`, `scripts/lib/git/pr-review-triage.mjs`와 대조 확인했습니다.

#### 품질 속성 및 제약

- **계층당 단일 권한**: 공통 의미는 한 루트에만 존재하며, 다른 루트의 복사본은 생성형 투영이거나 허용되지 않는 드리프트입니다.
- **공개 경계 격리**: 초안, 개인 경로, 시크릿, 분리된 `hy-business.web` 루트는 `validate:config-contracts`, `validate:boundary`, `verify:export`로 차단합니다.
- **묵시적 권한 승격 금지**: 정책, Skill, `.workspace/` 파일을 읽는 행위만으로 병합·릴리스·배포·시크릿 처리 승인이 부여되지 않습니다.
- **크로스 플랫폼 재현성**: 공유 문서·스크립트·워크플로에 개인 절대 경로를 하드코딩하지 않으며, 런타임 핀은 `.nvmrc`와 `package-lock.json`에 고정합니다.

## 적용과 확인

### 적용 방법

최상위 폴더를 추가하거나 소유 경계를 옮기거나 새로운 횡단 검사를 도입하기 전에 이 기술서에서 소유 계층과 인입 레인을 확인합니다. 향후 여러 변경에 영향을 주는 구조 결정은 `../02.decisions/`에 ADR을 함께 기록합니다.

### 확인 기준

- 루트 토폴로지, 작업 루트 `AGENTS.md` 범위, 경계 규칙이 `validate-agent-imports.mjs`, `validate-repository-boundary.mjs`, `validate-cross-links.mjs`와 일치해야 합니다.
- 문서 형식과 색인 일치는 `validate-document-profiles.mjs --check` 및 `validate-document-index-parity.mjs --architecture-description-directory docs/00.workspace/02.architecture/01.descriptions`를 통과해야 합니다.

## 관계와 출처

### 관련 문서

- `requires`: [워크스페이스 목적 및 경계 정책](../../01.project/0001-workspace.md) — 저장소 목적, 루트 표, 이중 레인 경계 규칙 소유.
- `requires`: [에이전트 거버넌스 아키텍처 정책](../../03.process/0005-architecture.md) — 권한 사슬과 ADR 결정 기준 소유.
- `requires`: [워크스페이스 SDLC 정책](../../03.process/0001-sdlc.md) — 사이트 변경 단계와 지속적 의미 승격 대상 소유.
- `designs`: [이중 인입 레인 및 비중복 계층화 CI 결정](../02.decisions/0003-dual-lane-intake-and-tiered-ci.md) — 인입 레인 분리 근거 기록.
- `related`: [멀티 공급자 에이전트 런타임 및 Hook 아키텍처](0002-agent-runtime-and-hooks.md) — `A` 계층 런타임 토폴로지 상세.
- `related`: [레지스트리 기반 문서 거버넌스 아키텍처](0003-document-governance-and-registry.md) — `T` 계층 레지스트리와 검증기 상세.
- `related`: [축약 GitFlow·계층화 CI·릴리스 배포 아키텍처](0004-git-ci-and-release-delivery.md) — `I` 계층 Git 및 CI/CD 토폴로지 상세.
- `related`: [buenhyden.github.io 웹 애플리케이션·라우팅·디자인 시스템 아키텍처](0005-buenhyden-web-application.md) — 구현된 `src/` 프런트엔드와 디자인 시스템 기준선 상세.
- `related`: [buenhyden.github.io 빌드 시점 콘텐츠·미디어·SEO·정적 내보내기 파이프라인](0006-buenhyden-content-and-export-pipeline.md) — 구현된 `content/`·`config/`·`scripts/` 빌드 및 정적 내보내기 파이프라인 상세.

### 외부 근거

이 저장소 토폴로지를 대체하는 외부 표준은 없으며, 경계는 `scripts/validation/`의 자체 검증기로 강제합니다.
