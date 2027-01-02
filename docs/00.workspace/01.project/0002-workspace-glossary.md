---
title: "블로그 워크스페이스 용어집"
version: "2.2.1"
type: "governance/workspace-glossary"
status: "active"
owner: "doc-governor"
updated: "2027-01-02"
artifact_id: "WS-PRJ-0002"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "operator Stage 00 migration approval (2026-12-14)"
---

# 블로그 워크스페이스 용어집

## 문서 개요

### 목적과 독자

이 문서는 Repository Vocabulary 중 워크스페이스 도메인 영역을 담당합니다. 공개 블로그를 빌드·검토·배포하는 데 특화된 용어를 정의하고 각 규칙의 소유 문서로 연결합니다. 용어 정의 자체는 어떠한 승인 권한도 부여하지 않습니다.

사이트를 변경하거나 발행 PR을 검토하거나 릴리스를 준비하는 유지보수자와 에이전트가 읽습니다.

### 책임과 적용 범위

사이트, 공개 콘텐츠, 발행 PR, 브랜치 관련 도메인 용어를 다룹니다. Task, evidence, approval, acceptance 같은 공급자 공통 실행·정책 용어는 [공통 용어집](../../../.agents/knowledge/glossary.md)이 소유하며 여기에서도 동일한 의미를 유지합니다.

## 내용 계약

### 입력과 전제

- Repository Vocabulary는 두 문서로 구성됩니다. [공통 용어집](../../../.agents/knowledge/glossary.md)이 공급자 공통 용어를 소유하고, 이 문서가 아래 도메인 용어를 소유합니다.
- 실제 운영 규칙과 승인 경계는 각 용어에 연결된 소유 문서가 보유하며 이 용어집에 복제하지 않습니다.

### 본문과 규칙

#### 용어 정의 규칙

각 행은 용어(`Term`), 적용 범위(`Scope`), 의미(`Meaning`), 소유자(`Owner`)를 제시합니다. `Meaning` 열에는 한국어 표기(`한국어:`)와 혼동하기 쉬운 비대상(`Not:`)을 함께 적습니다. 두 용어집은 서로의 정의를 복제하지 않습니다.

#### 로컬 용어 표

| Term                     | Scope              | Meaning                                                                                                                                                                                                                                                              | Owner                                                                  |
| :----------------------- | :----------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------- |
| site                     | Blog / delivery    | `src/`의 Next.js 애플리케이션, `config/` 설정, 정적 자산, 그리고 GitHub Pages가 서빙하는 정적 내보내기 산출물. 한국어: 사이트. Not: 게시된 글인 `content`.                                                                                                           | [`PRODUCT.md`](../../../PRODUCT.md), [`DESIGN.md`](../../../DESIGN.md) |
| content                  | Blog / publication | `content/` 아래에 게시된 글과 페이지. 발행 PR을 통과한 게시본만 존재하며 초안은 포함되지 않습니다. 한국어: 공개 콘텐츠. Not: 글을 렌더링하는 사이트 코드.                                                                                                            | [워크스페이스 정책](0001-workspace.md)                                 |
| publication pull request | Blog / publication | `blog-data`에서 열리거나(또는 단독 `content/pages/` 수정·게시 글 되돌리기용으로 여기서 생성되는) [워크스페이스 정책](0001-workspace.md) 허용 경로 한정 콘텐츠 전용 PR. 발행 검토 Role이 검토하고 SDLC 밖에서 운영자가 병합합니다. 한국어: 발행 PR. Not: 사이트 변경. | [승인 정책](../04.quality/0003-approval.md)                            |
| content package          | Blog / publication | 게시 글과 함께 전달되는 `config/taxonomy/` 하위 분류·메타데이터 파일(`topics-and-facets`, `rendering-profiles`, `tag-registry`). 검증 스키마는 `config/schemas/`에 있습니다. 한국어: 콘텐츠 패키지. Not: 개별 게시글 본문.                                           | [품질 정책](../04.quality/0002-quality.md)                             |
| public boundary          | Blog / security    | 빌드된 사이트에 노출되어도 되는 항목과 차단해야 하는 항목(초안, 비공개 참조, 시크릿, 사업 전용 루트, 미발행 경로)의 경계. 한국어: 공개 경계. Not: GitHub 저장소의 공개 여부 설정.                                                                                    | [품질 정책](../04.quality/0002-quality.md)                             |
| site change              | Blog / development | 사이트 코드, 테스트, 스크립트, 설정, 워크플로 또는 거버넌스에 대한 모든 변경. 리뉴얼을 포함해 SDLC를 따릅니다. 한국어: 사이트 변경. Not: 발행 PR.                                                                                                                    | [SDLC](../03.process/0001-sdlc.md)                                     |
| main                     | Blog / Git         | 보호된 프로덕션·릴리스 브랜치. 푸시 시 GitHub Pages를 빌드·배포하고 Release Please를 구동합니다. 한국어: 배포 브랜치. Not: 개발 또는 통합 브랜치.                                                                                                                    | [Git 정책](../03.process/0004-git.md)                                  |
| dev                      | Blog / Git         | 검토된 `feature/*` PR이 `main` 승격 전에 모이는 보호된 상시 통합 브랜치. 한국어: 통합 브랜치. Not: 직접 Pages 배포 브랜치.                                                                                                                                           | [Git 정책](../03.process/0004-git.md)                                  |
| feature branch           | Blog / Git         | `dev`에서 분기해 PR로 `dev`에 병합한 뒤 삭제하는 단기 개발 브랜치(`feature/<slug>` 또는 타입 접두사 별칭). 한국어: 기능 개발 브랜치. Not: `main`으로 직접 여는 PR.                                                                                                   | [Git 정책](../03.process/0004-git.md)                                  |
| hotfix branch            | Blog / Git         | `main`에서 분기해 PR로 `main`에 병합하고 `dev`에 역병합하는 긴급 프로덕션 수정 브랜치(`hotfix/<slug>`). 한국어: 긴급 수정 브랜치. Not: 일반 기능 개발 브랜치.                                                                                                        | [Git 정책](../03.process/0004-git.md)                                  |
| publication branch       | Blog / Git         | `main`에 병합하고 `dev`에 동기화하는 콘텐츠 전용 발행 PR의 헤드 브랜치(`publication/<slug>`). 한국어: 발행 브랜치. Not: 기능 개발 브랜치.                                                                                                                            | [Git 정책](../03.process/0004-git.md)                                  |

#### 공통 용어집과의 경계

용어 하나당 의미 소유자는 하나로 유지합니다. 원천 문서가 바뀌면 용어와 소비자를 같은 변경에서 함께 갱신합니다. 공급자 공통 성격의 용어는 여기에 중복 정의하지 않고 공통 용어집으로 옮깁니다.

## 적용과 확인

### 적용 방법

1. 먼저 [공통 용어집](../../../.agents/knowledge/glossary.md)을 확인하고, 이 블로그 저장소에 특화된 의미일 때만 여기에 용어를 추가합니다.
2. 공통 용어와 이름이 겹칠 때는 적용 범위를 밝히고 정의를 복사하지 않은 채 공통 용어집으로 링크합니다.
3. 연결된 소유 문서와 소비자를 같은 변경에서 갱신합니다.

### 확인 기준

```bash
node scripts/validation/validate-document-profiles.mjs --check
node scripts/validation/validate-cross-links.mjs
```

## 관계와 출처

### 관련 문서

- `requires`: [공통 용어집](../../../.agents/knowledge/glossary.md) — 공급자 공통 실행·정책 어휘.
- `requires`: [워크스페이스 정책](0001-workspace.md) — 저장소 목적과 루트 경계.
- `related`: [워크스페이스 아키텍처](../02.architecture/README.md) — 워크스페이스 아키텍처 기술서 및 결정 기록.
- `related`: [워크스페이스 제어 평면 아키텍처](../02.architecture/01.descriptions/0001-workspace-control-plane.md) — 저장소 루트와 인입 레인의 구조적 토폴로지.

### 외부 근거

이 용어집을 강제하는 별도 외부 표준은 없으며, 저장소의 공통 어휘 계약을 따릅니다.
