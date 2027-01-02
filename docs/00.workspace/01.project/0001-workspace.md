---
title: "워크스페이스 목적 및 경계 정책"
version: "3.4.2"
type: "governance/workspace-project"
status: "active"
owner: "doc-governor"
updated: "2027-01-03"
artifact_id: "WS-PRJ-0001"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "operator Stage 00 migration approval (2026-12-14)"
---

# 워크스페이스 목적 및 경계 정책

## 문서 개요

### 목적과 독자

이 저장소는 `https://buenhyden.github.io/` 단독 공개 블로그를 빌드·검토·리뉴얼·배포합니다.
Next.js 사이트 코드, 빌드 시점 설정 스키마와 분류 체계(`config/`), 게시된 한·영 Markdown 글, 배포 워크플로를 포함하며, 디자인 리뉴얼과 기능 개발을 지속할 수 있도록 자체 SDLC를 보유합니다.
별도의 사업 사이트와 참여 API는 비공개 `hy-business.web` 저장소로 분리되었으며 이 저장소의 범위에서 제외됩니다.

이 정책은 사이트를 변경하거나 발행 PR을 검토하거나 릴리스를 준비하는 유지보수자와 에이전트를 대상으로 합니다.

### 책임과 적용 범위

이 문서는 저장소의 목적, 작업 루트, 저장소가 수용하는 두 가지 변경 레인, 그리고 각 루트의 소유자를 정의합니다. 연결된 각 소유 문서는 자체 규칙을 유지하며, 이 정책은 그 본문을 중복 기술하지 않습니다.

## 내용 계약

### 입력과 전제

현재 요청, 변경된 파일, 루트 `package.json` 명령어, 그리고 아래에 연결된 소유 문서가 기준 입력입니다.

### 본문과 규칙

#### 프로젝트 정체성과 목적

이 저장소는 작성자, 검토자, 검증 게이트가 서로 다른 두 가지 변경 레인을 엄격히 분리해 수용합니다.

| Lane                     | 변경 대상                                                                                                                                                                    | 기록 및 검토                                                                                                          |
| :----------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------- |
| Site change              | `src/`, `config/{site,schemas,templates}/`, `public/`(`public/images/content/` 제외), `scripts/`, `tests/`, `docs/`, 에이전트 및 CI 파일                                     | [SDLC](../03.process/0001-sdlc.md): 변경 성격에 따라 Requirement, Spec, Plan, Task를 작성하고 이 저장소에서 검토·병합 |
| Publication pull request | `content/**`, `public/images/content/`의 게시 이미지, `config/taxonomy/**` — 비공개 글 작성 저장소에서 열거나 원천이 없는 단독 페이지 수정·되돌리기용으로 이 저장소에서 생성 | 발행 검토 Role이 검토하고 이 저장소에서 병합합니다. SDLC 변경이 아니므로 Spec 패키지를 열지 않습니다                  |

사이트 리뉴얼은 Site change 레인에 속하며, 제품 목적은 `PRODUCT.md`, 디자인 시스템은 `DESIGN.md`를 소유자로 삼아 동일한 SDLC를 따릅니다.
사업 사이트 자산(`business-content/`, `config/business/`, `api/`)은 오직 `hy-business.web`에만 속하며 공개 경계 검사에서 차단됩니다.

#### 지원 범위와 비대상

##### Working Rules

1. 발행 PR은 글을 작성하는 비공개 저장소 `blog-data`에서 들어오며, 두 저장소 사이의 유일한 연결 통로입니다. 그 밖의 동기화는 존재하지 않으며, 공유 거버넌스·내보내기 기록·원천 저장소의 추적 경로를 이 저장소에 두지 않습니다.
   원천이 없는 `content/pages/` 단독 페이지 수정이나 게시 글 되돌리기 역시 [승인 정책](../04.quality/0003-approval.md#publication-pull-requests)에 따라 동일한 발행 PR 형식으로 처리합니다.
2. 발행 PR은 `content/**`, 해당 글이 참조하는 `public/images/content/` 자산, 그리고 `config/taxonomy/**`만 변경할 수 있습니다. 사이트 코드·설정·워크플로 변경이 섞여 있으면 분리를 요청해 돌려보내며, 사이트 변경 부분은 SDLC를 따릅니다.
3. `content/`에는 게시된 글과 프로필 페이지(`entries/`, `topics/`, `series/`, `pages/`)만 보관합니다. 초안, 비공개 노트, 원천 자료는 이 저장소에 들어오지 않으며, 모든 문서의 프런트매터는 `config/schemas/*.schema.json`과 `config/taxonomy/*.json`을 통과해야 합니다.
4. 빌드된 사이트에 영향을 줄 수 있는 모든 변경은 [품질 정책](../04.quality/0002-quality.md)이 지정한 콘텐츠 계약, 초안 차단 가드, 정적 내보내기 검사를 통해 공개 경계를 검증합니다.
5. [승인 정책](../04.quality/0003-approval.md)이 지정한 승인 없이 배포, 발행, 병합, 릴리스 생성, 토큰 변경을 수행하지 않습니다.
6. 런타임 작업공간은 `.workspace-tmp/`(휘발성 임시 파일, 작업 종료 시 폴더 자체 삭제), `.workspace-memory/`(공용 SQLite 메모리·사실·진단), `.workspace-sessions/`(세션 체크포인트·요청 브리프·잠금·트레이스) 3대 Git 무시 폴더로 분리하며, 작업 격리는 `.worktrees/<id>`를 사용합니다. 레거시 `.workspace/` 경로에는 새 파일을 쓰지 않으며, 런타임 영역의 어떤 파일도 승인 권한이나 공식 Task 증거로 삼지 않고 비밀값이나 개인정보를 저장하지 않습니다.
7. 설정을 점검할 때는 경로와 자격증명 유사 키 이름만 보고하며, 저장된 실제 값은 절대 노출하지 않습니다.

#### 디렉터리 및 책임 경계

##### Authority

| Root                      | 소유 범위                                                                                                                              |
| :------------------------ | :------------------------------------------------------------------------------------------------------------------------------------- |
| `src/`                    | Next.js App Router 애플리케이션: 라우트, 컴포넌트, 로더, SEO, 렌더링, `src/app/design-system.txt`                                      |
| `config/`                 | 타입화된 사이트 JSON(`config/site/`), 분류·DRP(`config/taxonomy/`), JSON 스키마(`config/schemas/`), 콘텐츠 템플릿(`config/templates/`) |
| `content/`                | 게시된 한·영 글(`entries`), 주제(`topics`), 시리즈(`series`), 프로필 페이지(`pages`)만 포함                                            |
| `public/`                 | 공개 정적 자산: `images/`(`parallax`, `thumbnails`, `content`, `external`, `og`), `root-files/`, 생성된 검색·RSS·사이트맵 산출물       |
| `scripts/`                | 빌드 전 미디어·SEO·검색 생성기, 정적 내보내기 감사, 검증기, 에이전트 런타임 스크립트                                                   |
| `tests/`                  | 계약(`tests/contracts`), 단위(`tests/unit`), 통합(`tests/integration`), Playwright 정적 내보내기 E2E(`tests/e2e`) 테스트               |
| `docs/`                   | SDLC 기록 문서 및 Stage 00 워크스페이스 정책                                                                                           |
| `.agents/` 및 공급자 루트 | 에이전트 진입점, Role, Skill 및 공급자 바인딩                                                                                          |
| `PRODUCT.md`, `DESIGN.md` | 제품 목적·라우트·SEO·AdSense 계약; 시각·타이포그래피·패럴랙스·CLS 디자인 계약                                                          |
| `.github/workflows/`      | GitHub 호스트 러너에서 실행되는 자급자족 CI, Pages 배포(`pages-build-deploy.yml`), Release Please                                      |

자체 `AGENTS.md`를 두는 작업 루트는 `src`, `scripts`, `tests`, `docs` 및 그 하위 단계입니다. `content`에는 `AGENTS.md`를 두지 않으며 해당 Role은 [범위 정책](../../../.agents/governance/scopes.md)에 정의합니다.

##### Readiness and Handoff

사이트 변경은 Spec 기준에 검증 증거가 연결되고 품질 정책이 선택한 검사가 통과했을 때 준비 완료 상태가 됩니다. 발행 PR은 발행 검토 Role이 차단 결함을 보고하지 않고 공개 경계 검사를 통과했을 때 준비 완료 상태가 됩니다. 한 Role이 사이트·콘텐츠·배포 영역을 모두 넘나들지 않도록 각 소유자 간 인계 절차를 따릅니다.

## 적용과 확인

### 적용 방법

[프로젝트 정체성과 목적](#프로젝트-정체성과-목적)에서 변경 레인을 판별하고, [Authority](#authority)에서 소유 루트를 확인한 뒤 [Working Rules](#working-rules)를 적용합니다.

### 확인 기준

변경된 루트에 대해 [품질 정책](../04.quality/0002-quality.md)이 선택한 검사를 실행하고 실제 명령어와 결과를 소유 Task 또는 PR에 기록합니다.

## 관계와 출처

### 관련 문서

- `requires`: [워크스페이스 용어집](0002-workspace-glossary.md) — 이 저장소의 도메인 특화 용어 정의.
- `requires`: [SDLC](../03.process/0001-sdlc.md) — 사이트 변경 단계, 기록 산출물, 승격 대상.
- `requires`: [승인 정책](../04.quality/0003-approval.md) — 승인 분류 및 발행 PR 검토·병합 규칙.
- `requires`: [품질 정책](../04.quality/0002-quality.md) — 공개 경계 검사 및 CI 게이트 배치.
- `requires`: [범위 정책](../../../.agents/governance/scopes.md) — 쓰기 소유권 및 `content/` 발행 검토 Role.
- `related`: [워크스페이스 제어 평면 아키텍처](../02.architecture/01.descriptions/0001-workspace-control-plane.md) — 6계층 구조와 이중 인입 레인 토폴로지.
- `related`: [buenhyden.github.io 웹 애플리케이션 아키텍처](../02.architecture/01.descriptions/0005-buenhyden-web-application.md) — 상시 프런트엔드·라우팅·디자인 시스템 구조.
- `related`: [buenhyden.github.io 콘텐츠 및 정적 내보내기 파이프라인](../02.architecture/01.descriptions/0006-buenhyden-content-and-export-pipeline.md) — 빌드 시점 콘텐츠·미디어·SEO·정적 내보내기 파이프라인.
- `related`: [`PRODUCT.md`](../../../PRODUCT.md) — 상시 제품 목적·라우트·SEO/AdSense 계약.
- `related`: [`DESIGN.md`](../../../DESIGN.md) — 상시 시각·타이포그래피·패럴랙스·디자인 시스템 계약.

### 외부 근거

위 본문과 관련 문서에 연결된 기준 외에 별도의 외부 근거를 따르지 않습니다.
