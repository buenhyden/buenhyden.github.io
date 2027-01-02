---
title: "코드 리뷰 및 PR 운영 가이드"
version: "1.6.1"
type: "operation/guide"
status: "active"
owner: "doc-writer"
updated: "2027-01-01"
artifact_id: "GDE-0003"
layer: "operations"
scope:
  subject: "pages"
  layer: "product"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 코드 리뷰 및 PR 운영 가이드

## 문서 개요

### 목적과 독자

독자 목적: how-to

공개 블로그(`https://buenhyden.github.io/`)에서 `feature/* -> dev -> main`, `hotfix/* -> main`, `publication/* -> main` 풀 리퀘스트를 작성·자가 점검·검토·병합하는 1인 운영자와 읽기 전용 리뷰 에이전트(`code-reviewer`, `style-inspector`, `security-analyst`, `performance-analyst`, `architecture-reviewer`, `publication-reviewer`)가 사용합니다.

이 가이드를 따르면 포맷팅·린트·타입·커밋/PR 제목·공개 경계 같은 기계적 검사는 로컬 Hook과 CI에 완전히 위임하고, 사람과 에이전트 리뷰는 설계 경계, 엣지케이스 로직, 보안·신뢰 경계, 성능/CLS 및 문서 정합성에만 집중해 중복 없는 일관된 품질로 PR을 병합할 수 있습니다.

- **브랜치·보호 규칙 정책 원본**: [WS-PRC-0004](../../00.workspace/03.process/0004-git.md)
- **위험 등급별 리뷰 근거·QA 배치 정책 원본**: [WS-QUA-0002](../../00.workspace/04.quality/0002-quality.md)
- **병합·배포·보호 설정 승인 경계**: [승인 정책](../../00.workspace/04.quality/0003-approval.md)
- **공개 경계·개인정보 정책**: [POL-0001](../02.policies/0001-public-boundary-and-privacy-policy.md)
- **정적 빌드·배포·라이브 스모크 절차**: [RUN-0003](../03.runbooks/0003-deploy.md)

### 책임과 적용 범위

정상 흐름과 문제 해결을 설명합니다. 규칙과 승인은 위에 연결한 원본이 소유합니다.

## 내용 계약

### 입력과 전제

- 저장소 루트에서 Node.js(`.nvmrc`의 판본)와 `npm ci`로 설치된 의존성 및 Husky Hook(`.husky/_`, `npm run prepare` 자동 등록)이 준비되어 있어야 합니다.
- PR 작성 및 상태 확인에 GitHub CLI(`gh`) 또는 GitHub Web UI를 사용할 수 있어야 합니다.
- PR 자동 분류·트리아지 설정: `.github/workflows/ci.yml`, `scripts/lib/git/pr-review-triage.mjs`, `.github/labeler.yml`, `.github/CODEOWNERS`, `.github/pull_request_template.md`.
- 1인 운영 개인 저장소로서 `dev`와 `main`은 모두 PR 필수(`required_approving_review_count: 0`, 대화 해결 필수, 필수 상태 검사 통과 필수)로 보호되며, `dev` 또는 `main`으로의 직접 푸시와 `gh pr merge --admin` 강제 병합은 금지됩니다.
- `main` 병합, `publication/*` 발행 PR 병합, 릴리즈 및 보호 설정 변경은 [승인 정책](../../00.workspace/04.quality/0003-approval.md)에 따라 운영자의 명시적 승인이 필요합니다.
- 에이전트 리뷰 결과는 독립 근거 자료일 뿐 사람의 병합 승인을 대체하지 않습니다.

### 본문과 규칙

#### Procedure

##### Steps

| Step | Action                                                                                                     | Expected Result                                                                                                          | On Failure                                                                  |
| ---- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| 1    | 하나의 명확한 목적으로 `feature/*`(기준 `dev`) 또는 `hotfix/*`(기준 `main`) 브랜치를 만들고 변경을 나눈다. | 비생성 diff가 권장 상한(`<= 500`줄, `XS~M`) 안에 머물고 관련 없는 파일이 섞이지 않는다.                                  | 서로 다른 관심사를 별도 커밋·PR로 분리한다.                                 |
| 2    | 커밋 전 로컬 훅(`.husky/pre-commit`, `.husky/commit-msg`)과 변경 표면에 맞는 최소 검증을 실행한다.         | Oxfmt, staged Oxlint, 문서 수명주기·리비전 감사, Commitlint(`<= 75`자)와 범위별 테스트가 종료 코드 `0`이다.              | 오류를 수정한 뒤 다시 커밋하며 `--no-verify`는 사용하지 않는다.             |
| 3    | PR 제목을 Conventional Commits(`<= 75`자)로 작성하고 `.github/pull_request_template.md`의 항목을 채운다.   | 위험 등급, 리뷰 기록(Low는 자가 점검), 의미적 체크리스트와 실제 실행한 검증 결과가 기록된다.                             | PR 제목 길이나 형식을 보정하고 누락된 검증·리스크 메모를 보완한다.          |
| 4    | CI의 `Classify changes and target tier` 요약과 자동 라벨(`labeler.yml`)을 확인한다.                        | Diff 크기(`XS~XL`), 최소 위험 등급, 권장 리뷰 초점, `publication/*` 경로 게이트와 필수 CI 체크(`ci`, `validate`)가 뜬다. | `publication/*` 허용 경로 위반이나 PR 제목 Commitlint 실패를 즉시 수정한다. |
| 5    | 위험 등급에 맞춰 자동 검증 외의 의미적 리뷰(자가 점검 / 읽기 전용 에이전트 / 운영자 정밀 검토)를 수행한다. | `CRITICAL`·`HIGH` 결함이 모두 해소되고 모든 리뷰 스레드가 해결(`resolved`)되며, Medium과 High의 리뷰 기록이 댓글에 있다. | 수정 커밋을 추가하고 해당 diff만 재검토한 뒤 CI 녹색을 다시 확인한다.       |
| 6    | 필수 상태 검사가 최신 HEAD SHA에서 모두 통과한 뒤 `--merge --match-head-commit <sha>`로 병합한다.          | 커밋 이력과 `<commit>:<path>` 증적이 보존되고(`dev -> main` 시 `--delete-branch` 미사용), 브랜치가 동기화된다.           | 실패·취소·구버전 SHA 체크가 있으면 병합을 중단하고 원인을 해소한다.         |

###### 1. 자동 검증 vs 수동 리뷰 역할 분리

| 영역                                                | 전담 소유자(자동화)                                          | 사람·에이전트 리뷰어의 역할                               |
| :-------------------------------------------------- | :----------------------------------------------------------- | :-------------------------------------------------------- |
| 코드·문서 포맷팅과 줄바꿈                           | Oxfmt (`.husky/pre-commit`, `ci.yml`의 `format:check`)       | **수동 지적 금지** — 자동 게이트 통과 여부만 확인         |
| 문법·훅 규칙·미사용 변수·Next.js 정적 린트          | Oxlint (`.husky/pre-commit` staged, `ci.yml` `code`)         | **수동 지적 금지** — 규칙 예외 주석의 타당성만 검토       |
| 타입 안전성                                         | `tsc --noEmit` (`ci.yml` `code`)                             | `any`/단언 남용 여부와 도메인 경계 타입 설계만 검토       |
| 커밋 메시지 및 PR 제목 형식(`<= 75`자)              | Commitlint (`.husky/commit-msg`, `ci.yml` PR 제목·범위)      | 변경 의도가 제목·본문에 명확히 드러나는지 확인            |
| 공개 경계·초안 차단·`publication/*` 허용 경로       | `validate:boundary`, `pr-review-triage.mjs`, `verify:export` | 비공개 맥락·민감 문맥·번역 누락 여부 최종 확인            |
| 설계 경계·로직 엣지케이스·보안·성능/CLS·명명·가독성 | 자동화 불가(의미적 영역)                                     | **핵심 리뷰 집중 영역** (PR 템플릿 체크리스트 및 4도메인) |

###### 2. 위험 등급(`Risk Tier`)별 리뷰 기준

`scripts/lib/git/pr-review-triage.mjs`가 변경 경로와 브랜치에서 최소 위험 등급을 자동 산출하며, 작성자는 영향 범위에 따라 등급을 올릴 수 있습니다. 고위험 경로의 원본은 이 스크립트의 목록이며 라벨 설정은 단위 테스트로 일치를 확인합니다. Low는 PR 본문에 "자가 점검"만 적습니다. Medium과 High는 리뷰어, 리뷰한 커밋, 남은 지적을 `gh pr comment <n> --body-file <파일>`로 PR 댓글에 남깁니다. 본문을 고치면 CI가 다시 돌지만 댓글은 CI를 실행하지 않습니다. 병합 직전의 확인은 [Git 및 저장소 거버넌스 정책](../../00.workspace/03.process/0004-git.md#integration-strategy)을 따릅니다.

| 등급       | 자동 매칭 주요 경로 / 조건                                                                                                                                                                                       | 필수 리뷰 수준 (`WS-QUA-0002` 연계)                                                              |
| :--------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------- |
| **Low**    | 일반 문서(`docs/05.operations/`, `README.md`, 템플릿 등), 단순 문구·오타                                                                                                                                         | 자동 게이트(`documents`, `commit_and_boundary`) + 작성자 간략 자가 점검                          |
| **Medium** | `src/` 일반 UI·로직, `scripts/`, `config/`, `content/`, `tests/`, `docs/03.specs/`, `dev -> main` 승격                                                                                                           | 자동 게이트 + PR 템플릿 의미적 체크리스트 자가 점검 + 새 컨텍스트의 읽기 전용 에이전트 리뷰 1회  |
| **High**   | `scripts/lib/git/pr-review-triage.mjs`의 `HIGH_RISK_*` 목록(CI·Hook·에이전트 설정, Stage 00 정책, 신뢰 경계 코드, 의존성), `hotfix/*`, `publication/*`. Task에 `accepted` 행을 넣는 PR은 자동 등급이 낮아도 High | 자동 게이트 + 4-도메인 정밀 리뷰(보안·아키텍처·성능·가독성) + 운영자 최종 diff 및 반례 직접 검토 |

###### 3. PR 크기 가이드 및 예외

- **권장 크기**: `XS`(`<= 50`줄), `S`(`<= 200`줄), `M`(`<= 500`줄) — `package-lock.json`, `src/generated/**`, `public/{search-index.*,sitemap.xml,rss.*,feed.xml}`, 바이너리 자산은 자동 제외됩니다.
- **분할 권고 (`L`: `501~1000`줄, `XL`: `> 1000`줄)**: `dev -> main` 승격 PR이 아닌 일반 `feature/*` PR이 `500`줄을 넘으면 GitHub Actions Step Summary에 분할 권고 안내가 표시됩니다(하드 차단은 하지 않으나 논리 단위 분할을 권장합니다).
- **라벨 (`.github/labeler.yml`)**: `publication`과 `promotion`은 브랜치 이름으로, `risk: high`는 위 고위험 목록으로 자동 부착됩니다.

###### 4. `CODEOWNERS` 및 병합 규칙

- `.github/CODEOWNERS`는 모든 경로를 운영자 한 명에게 맡깁니다. 리뷰어가 늘면 그때 경로별 규칙을 추가합니다.
- 모든 PR은 **Merge commit**(`gh pr merge <n> --merge --match-head-commit <sha>`)으로 병합합니다. `feature/* -> dev` 병합 시 `--delete-branch`로 작업 브랜치를 정리하고, `dev -> main` 승격 병합 시에는 영구 `dev` 브랜치를 보존하기 위해 `--delete-branch`를 생략합니다.

#### Troubleshooting

##### Symptoms

- **PR 제목 검사(`Validate PR title`)가 실패함**: PR 제목이 Conventional Commits(`<type>(<scope>): <description>`) 형식을 벗어나거나 75자를 초과한 경우입니다(Dependabot PR은 200자까지 허용).
- **`[publication-path-gate]` 오류로 `changes` 잡이 실패함**: `publication/*` 브랜치에 `content/**`, `public/images/content/**`, `config/taxonomy/**` 이외의 코드·설정·문서 파일이 포함된 경우입니다.
- **GitHub에서 `dev -> main` 머지 커밋이 거부됨**: `main` 브랜치 보호 규칙에 `Require linear history`가 켜져 있으면 병합 커밋(`--merge`)이 거부될 수 있습니다.
- **본문을 고쳤는데 CI가 다시 돎**: 제목, 대상 브랜치, 본문 가운데 무엇을 고쳐도 전체 검사가 새로 돌고 진행 중인 실행은 취소됩니다. PR을 연 뒤의 리뷰 결과와 추가 검증은 본문 대신 댓글에 남깁니다.
- **리뷰 에이전트 실행 시 포맷팅 관련 잡음이 반복됨**: 로컬 `.husky/pre-commit`이나 `npm run format:check` 결과를 전달하지 않고 리뷰를 요청한 경우입니다.

##### Next Action

1. PR 제목 실패 시 GitHub에서 제목을 75자 이내 Conventional Commits로 고칩니다. 제목이나 대상 브랜치를 바꾸면 CI가 새로 실행됩니다. 이전 실행을 재실행하면 옛 제목을 다시 검사하므로 새 실행의 결과를 봅니다.
2. `publication/*` 경로 위반 시 비허용 파일을 별도 `feature/* -> dev` PR로 분리하고 게시 브랜치에서 제거합니다.
3. `main` 보호 규칙의 `Require linear history` 충돌이 발생하면 운영자 승인 하에 저장소 설정(`Settings -> Branches -> main`)에서 `Require linear history`를 해제해 `WS-PRC-0004`의 merge-commit 정책과 일치시킵니다.
4. 에이전트 리뷰 요청 시 이미 통과한 CI/로컬 검사 결과(`lint`, `format:check`, `typecheck`, `test:*`)를 입력 컨텍스트로 전달해 기계적 재검사를 방지합니다.

## 적용과 확인

### 적용 방법

전제를 확인한 뒤 [Steps](#steps)를 순서대로 따르고, 막히면 [Troubleshooting](#troubleshooting)을 봅니다.

### 확인 기준

- 모든 PR의 Actions Summary에 **CI Tier Routing & PR Review Triage** 표(대상/헤드 브랜치, 비생성 Diff 크기 버킷, 최소 Risk Tier, 권장 리뷰 초점, 라우팅 플래그)가 출력됩니다.
- `Commitlint & Public Boundary` 잡이 PR 제목과 커밋 범위를 검증하고, `publication/*` PR이 허용 경로(`content/**`, `public/images/content/**`, `config/taxonomy/**`) 밖 파일을 건드리면 `changes` 잡이 즉시 실패합니다.
- `publication` 라벨은 `publication/*` 브랜치에만, `risk: high` 라벨은 고위험 경로나 브랜치에만 붙습니다.

## 관계와 출처

### 관련 문서

- `requires`: [WS-PRC-0004](../../00.workspace/03.process/0004-git.md) — 브랜치 전략, 보호 규칙 및 커밋·PR 제목 계약 원본
- `requires`: [WS-QUA-0002](../../00.workspace/04.quality/0002-quality.md) — 위험 등급별 리뷰 근거(`Review Evidence Grades`) 및 단계별 QA 매트릭스
- `requires`: [승인 정책](../../00.workspace/04.quality/0003-approval.md) — 병합·발행·배포·보호 설정 승인 경계
- `operates`: [POL-0001](../02.policies/0001-public-boundary-and-privacy-policy.md) — 공개 경계, 발행 PR 경계 및 개인정보 정책
- `operates`: [RUN-0003](../03.runbooks/0003-deploy.md) — `main` 병합 후 정적 빌드·배포 및 라이브 스모크 절차
- `verifies`: [WS-QUA-0001](../../00.workspace/04.quality/0001-validation.md) — 변경 표면별 로컬 검증 명령

### 외부 근거

외부 자료를 기준으로 삼지 않습니다.
