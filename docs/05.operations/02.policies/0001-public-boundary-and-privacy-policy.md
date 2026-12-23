---
title: "공개 경계·보안·개인정보 운영 정책"
version: "1.4.0"
type: "operation/policy"
status: "active"
owner: "security-analyst"
updated: "2026-12-23"
artifact_id: "POL-0001"
layer: "operations"
scope:
  subject: "pages"
  layer: "product"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 공개 경계·보안·개인정보 운영 정책

## 문서 개요

### 목적과 독자

이 정책은 단독 공개 블로그(`https://buenhyden.github.io/`)의 코드·콘텐츠·설정·정적 산출물(`./out`)에서
비공개 사업 자산, 미승인 초안, 비밀값, XSS 공격 표면, 원시 개인 연락처 수확 위험, 언어 간 검색·메타데이터 누출 및
과도한 브라우저 추적 데이터를 차단하기 위한 운영 규범을 정의합니다.

이 문서에서 대문자 `MUST`, `MUST NOT`, `SHOULD`, `MAY` 키워드는 RFC 2119 및 RFC 8174(BCP 14)의 규범적 의미로
해석합니다. 단, 문서의 규범 키워드는 실행·병합·배포 권한을 부여하지 않으며, 권한 경계는
[승인 정책](../../00.workspace/04.quality/0003-approval.md)이 소유합니다.

### 책임과 적용 범위

- **적용 대상**: 이 저장소의 웹 애플리케이션(`src/`), 게시 콘텐츠(`content/`), 빌드 설정(`config/`), 공개 정적 자산(`public/`), 빌드·감사 스크립트(`scripts/`), 테스트(`tests/`), 정적 내보내기 산출물(`./out`) 및 GitHub Pages 배포 아카이브.
- **적용 소비자**: `frontend-implementer`, `backend-implementer`, `security-analyst`, `public-boundary-guard`, `publication-reviewer`, `qa-engineer`, `devops-engineer` 및 저장소 운영자.
- **제외 범위**: 별도 비공개 저장소 `hy-business.web`(사업 사이트·API)의 내부 정책, 작업 공간 에이전트 권한([승인 정책](../../00.workspace/04.quality/0003-approval.md)), 브랜치·릴리스 전략([브랜치 정책](../../00.workspace/03.process/0004-git.md)), 구체적인 배포 명령 절차([RUN-0003](../03.runbooks/0003-deploy.md)).

## 내용 계약

### 입력과 전제

변경할 파일, 빌드된 `./out` 산출물, 아래 규칙이 가리키는 설정과 검사 결과가 입력입니다.

### 본문과 규칙

#### Rules

##### Requirements

| Rule ID      | Condition                                            | Requirement                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Enforcement                                                                                                                                                                                                    | Evidence                                                                                                                                                                                                                                                                                             |
| :----------- | :--------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| POL-0001-R01 | 저장소 모든 변경 및 발행 PR                          | 사업 사이트 전용 루트(`api/`, `business-content/`, `config/business/`, `*.business.tsx?`, `business-site-deploy.yml`)와 개발·샌드박스 잔재(`nano-vault-overrides`, `DevPreviewBar`, `sw.js`, `secrets.ts`)를 포함해서는 안 된다(`MUST NOT`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | `npm run validate:boundary`, `npm run verify:export`, CI `commit_and_boundary`                                                                                                                                 | `validate-repository-boundary.mjs` 및 `verify-static-export.mjs` 종료 코드 `0`                                                                                                                                                                                                                       |
| POL-0001-R02 | `content/**` 게시본·프런트매터·설정 변경             | `draft: true` 초안, 비공개 로컬 절대 경로, 비밀값·토큰 유사 문자열, 출처 저장소 전용 용어는 공개 저장소 및 `./out`에 포함되어서는 안 된다(`MUST NOT`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `npm run validate:draft-guard:strict`(초안), `npm run validate:boundary`(거버넌스 문서의 출처 용어). 글 본문의 로컬 경로·비밀값·출처 용어는 자동 검사가 없어 `public-boundary-check` 검색과 사람 검토로 막는다 | `validate-draft-guard.mjs --strict`, `validate-config-contracts.mjs`, `tests/contracts/content-and-boundary.contract.test.ts` 통과                                                                                                                                                                   |
| POL-0001-R03 | 마크다운 HTML 렌더링 및 JSON-LD 직렬화               | 모든 마크다운 HTML은 `rehype-sanitize`와 `https:`/`http:`/`mailto:` 프로토콜 화이트리스트를 통과해야 하며(`MUST`), 모든 JSON-LD는 `src/lib/safe-json-ld.ts`로 `<`를 `\u003c`로 이스케이프해 출력해야 한다(`MUST`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `src/lib/content-loader.ts`, `src/lib/safe-json-ld.ts`, `npm run test:unit`, `npm run verify:export`                                                                                                           | `tests/unit/{content-loader,safe-json-ld}.unit.test.ts`·`tests/integration/markdown-pipeline.integration.test.ts` XSS 차단 케이스 및 `verify:export` JSON-LD 검사 통과                                                                                                                               |
| POL-0001-R04 | 저자 연락처 및 About 페이지 정적 HTML                | 정적 내보내기된 About HTML(`out/{ko,en}/pages/about/index.html`)에는 원시 `mailto:` 링크가 노출되어서는 안 되며(`MUST NOT`), 연락처는 `config/site/author.config.json`의 분리 필드에서 사용자 상호작용 후 조합해야 한다(`MUST`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | `src/components/ProfileViews.tsx`, `npm run verify:export`, `npm run test:e2e`                                                                                                                                 | `verify-static-export.mjs` About 원시 `mailto:` 검사 및 `tests/e2e/{static-export,functional-and-a11y}.spec.ts` 통과                                                                                                                                                                                 |
| POL-0001-R05 | 이중언어(`ko` / `en`) 사전·검색 색인·피드·`hreflang` | 각 라우트는 활성 로케일 사전만 로드해야 하며(`MUST`), `search-index.{ko,en}.json`과 `rss.{ko,en}.xml`은 반대 언어 문서를 포함해서는 안 된다(`MUST NOT`). `alternates.languages`(`hreflang`)는 실제 대응 번역 파일이 존재할 때만 출력해야 한다(`MUST`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `src/lib/seo.ts`, `scripts/content/generate-static-seo-and-search.mjs`, `npm run test:unit`, `npm run verify:export`                                                                                           | `tests/unit/{content-loader,safe-json-ld}.unit.test.ts`·`tests/integration/markdown-pipeline.integration.test.ts`, `tests/contracts/content-and-boundary.contract.test.ts`, `verify:export`의 검색·RSS 격리 검사 통과. `hreflang` 출력을 확인하는 자동 검사는 없어 `src/lib/seo.ts` 코드 리뷰로 확인 |
| POL-0001-R06 | `./out` 정적 산출물 및 GitHub Pages 업로드 아카이브  | `./out`에는 `.nojekyll`과 `404.html`이 존재해야 하며(`MUST`), `out/content/` 또는 원시 `*.md` 파일이 노출되어서는 안 된다(`MUST NOT`; `out/images/content/*` 최적화 이미지는 허용). 배포 아카이브에는 심볼릭/하드링크와 숨김 dotfile이 없어야 한다(`MUST NOT`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | `npm run verify:export`, `.github/workflows/pages-build-deploy.yml`, `npm run test:workflows`                                                                                                                  | `verify-static-export.mjs`, `pages-build-deploy.yml` tar 목록 `diff`·SHA-256 감사, `validate-pages-workflow.mjs` 통과                                                                                                                                                                                |
| POL-0001-R07 | 브라우저 저장소(`localStorage`) 및 개인정보 최소화   | 블로그는 회원가입·로그인·자체 추적 서버를 운영하지 않으며(`MUST NOT`), 브라우저 `localStorage`는 UI 편의 키(`buenhyden-spatial-theme`, `buenhyden-locale`, `buenhyden-recent-searches`, `buenhyden-reader-font-size`)와 광고를 설정했을 때만 쓰는 광고 동의 키(`buenhyden-consent`)로 한정하고 개인정보 안내 페이지(`/{ko,en}/privacy/`)에 고지해야 한다(`MUST`). 동의 키의 고지 시점은 R08을 따른다.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `src/app/layout.tsx`, `src/components/{BlogShell,EntryReaderView}.tsx`, `content/pages/privacy/_index(.en).md`, 코드 리뷰                                                                                      | `content/pages/privacy/_index(.en).md` 고지 일치 및 `tests/e2e/{static-export,functional-and-a11y}.spec.ts` `/privacy/` 검증                                                                                                                                                                         |
| POL-0001-R08 | 선택적 Google AdSense·GA4·Giscus 외부 서비스 통합    | 허용된 광고 표면은 `BlogEditorialAdSlot`뿐이며(`MUST`), `NEXT_PUBLIC_ADSENSE_CLIENT_ID`가 설정되고 뷰포트 근접(`IntersectionObserver`, `rootMargin: '250px'`) 조건이 충족될 때만 지연 로드해야 한다(`MUST`). 방문자가 푸터 개인정보 안내 창에서 동의하기 전(`buenhyden-consent`가 `granted`가 아닌 모든 상태)에는 광고 스크립트를 로드해서는 안 되며(`MUST NOT`), 같은 곳에서 철회할 수 있어야 한다(`MUST`). 다음 세 가지를 모두 마치기 전에는 이 변수를 설정해서는 안 된다(`MUST NOT`): (1) 광고 사용, 동의 키, AdSense가 쓰는 쿠키·저장소를 개인정보 안내 페이지와 푸터 문구에 고지, (2) 실제 브라우저에서 동의 전과 철회 후 광고 요청이 없음을 확인, (3) 운영자가 법률·Google 동의 요건을 확인. 동의 기능은 광고만 다루므로 분석용 동의를 구현하기 전에는 GA4를 추가해서는 안 된다(`MUST NOT`). 미설정·미동의·차단 시 CLS 0을 유지한 채 시리즈 추천으로 폴백해야 하며(`MUST`), CI·배포 워크플로는 repository secret을 사용해서는 안 된다(`MUST NOT`). `NODE_AUTH_TOKEN`에는 실행마다 발급되는 읽기 전용 `github.token`만, 의존성 설치 단계에서만 쓴다(`MUST`). | `src/components/{EditorialAdSlot,AdConsent}.tsx`, `npm run test:unit`, `npm run test:workflows`                                                                                                                | `tests/unit/{editorial-ad-slot,ad-consent}.unit.test.tsx`, `validate-pages-workflow.mjs` 통과                                                                                                                                                                                                        |

##### Exceptions

- **원칙**: 공개 경계(`POL-0001-R01`, `POL-0001-R02`), XSS 정제(`POL-0001-R03`), 원시 `mailto:` 차단(`POL-0001-R04`), repository secret 금지(`POL-0001-R08`)에는 상시 예외를 허용하지 않습니다.
- **임시 예외 절차**: 테스트 목적의 외부 임베드 도메인 허용이나 새 `localStorage` 키 추가 등 불가피한 예외가 필요하면 사유·대상 경로·위험·만료 조건(날짜 또는 완료 조건)·철회 절차를 PR 설명과 연관 Task에 명시하고, `security-analyst` 검토 및 저장소 운영자의 명시적 승인을 받아야 합니다.
- **만료 및 에스컬레이션**: 만료 시점이 도래했거나 자동 검증이 예외 범위를 넘어서는 위반을 감지하면 즉시 예외를 철회하고 해당 변경의 병합·배포를 중단한 뒤 운영자에게 에스컬레이션합니다.

#### Enforcement

##### Mechanisms

- **PR 단계**: 모든 PR은 `validate:boundary`를, 콘텐츠·분류·사이트 설정을 바꾸는 PR은 `content_contracts`(스키마, 초안 차단, 구조, 코퍼스 계약)를 통과해야 합니다. `main` 대상 PR은 사이트나 콘텐츠가 바뀌면 `verify:export`와 브라우저 E2E까지 통과해야 합니다. 단계별 검사 배치는 [품질 정책](../../00.workspace/04.quality/0002-quality.md#ci-gate-placement)이 소유합니다.
- **프로덕션 배포(`main`)**: `.github/workflows/pages-build-deploy.yml`이 사이트 산출물 변경 푸시(문서·거버넌스·테스트 전용 푸시는 `paths-ignore`로 생략, `workflow_dispatch`는 항상 실행)에 대해 자급자족 단일 `npm run build` → `verify:export`, `./out` 대 Pages tar 아카이브 목록 비교(`diff`) 및 SHA-256 해시 확인, 배포 후 `smoke_post_deploy`를 수행합니다. 구체적인 실행·중단·복구 명령은 [RUN-0003](../03.runbooks/0003-deploy.md)을 따릅니다.
- **실패 시 조치**: 위 검사 중 하나라도 실패하면 PR 병합과 Pages 아티팩트 업로드를 차단하고, 위반 원인을 제거한 뒤 실패한 검사를 다시 실행해 통과 증적을 확보합니다.

##### Limits

- 정적 분석과 `verify:export`는 빌드 시점 산출물과 패턴 기반 유출을 검사하지만, 사용자가 작성한 글 본문의 미묘한 문맥적 개인정보(예: 비정형 개인 일정·주소 서술)까지 자동 식별하지는 못합니다. 이는 발행 PR의 사람 검토(`publication-reviewer` 및 운영자 승인)로 보완합니다.
- 서드파티 서비스(GitHub Discussions/Giscus, Google AdSense, Google Analytics) 내부의 데이터 처리·쿠키 정책 변경은 이 저장소 CI에서 관측할 수 없으므로, 외부 정책 변경 시 운영자가 수동으로 `/privacy/` 안내와 본 정책을 점검합니다.
- 광고 동의 기능은 `NEXT_PUBLIC_ADSENSE_CLIENT_ID`가 설정됐을 때만 화면에 나타나며, 지금은 설정하지 않아 광고도 동의 키도 쓰지 않습니다. 단위 테스트는 스크립트 삽입 여부만 확인하고, 변수 설정을 막는 자동 검사는 없으므로 R08의 활성화 조건은 사람이 확인합니다. 철회는 페이지를 새로고침해 스크립트를 멈추지만 AdSense가 이미 남긴 쿠키·저장소는 지우지 않습니다. GA4 코드는 없습니다.

#### Ownership

##### Owner

- **정책 소유자**: `security-analyst` — 공개 경계, 콘텐츠 정제, 개인정보 최소화 규범의 최신성과 기술적 정합성을 유지합니다.
- **검토 및 거버넌스**: `public-boundary-guard`, `publication-reviewer`, `doc-governor` — 변경이 경계 규칙과 Stage 99 문서 계약에 부합하는지 검토합니다.
- **집행 구현**: `frontend-implementer`, `backend-implementer`, `qa-engineer`, `devops-engineer` — 코드·스크립트·테스트·워크플로 강제 지점을 구현·유지합니다.
- **최종 승인**: 저장소 운영자 — 정책 개정, 예외 승인, 발행 PR 병합 및 공개 배포를 최종 승인합니다.

##### Review Triggers

다음 변경이 발생하면 이 정책을 재검토하고 필요 시 판본을 올려 갱신합니다.

1. 새 서드파티 스크립트, 분석 도구, 광고 네트워크, 댓글 위젯 또는 브라우저 저장소 키(`localStorage`/쿠키)를 추가하거나 변경할 때.
2. 마크다운 정제 파이프라인(`src/lib/content-loader.ts`), JSON-LD 직렬화(`src/lib/safe-json-ld.ts`), 또는 About 연락처 처리 방식을 변경할 때.
3. 공개 경계 검사 스크립트(`validate-repository-boundary.mjs`, `verify-static-export.mjs`, `validate-draft-guard.mjs`) 또는 Pages 배포 아카이브 감사 규칙을 변경할 때.
4. `content/pages/privacy/_index(.en).md`의 고지 내용과 실제 코드 동작 사이에 드리프트가 발견될 때.

## 적용과 확인

### 적용 방법

변경 전에 해당하는 [규칙](#requirements)을 찾고, 예외가 필요하면 [절차](#exceptions)를 먼저 밟습니다.

### 확인 기준

[Mechanisms](#mechanisms)의 검사가 해당 커밋에서 모두 통과해야 합니다. 검사로 볼 수 없는 부분은 [Limits](#limits)에 있습니다.

## 관계와 출처

### 관련 문서

- `requires`: [승인 정책](../../00.workspace/04.quality/0003-approval.md) — 병합·발행·배포·보호 설정 승인 경계
- `requires`: [브랜치 및 릴리스 정책](../../00.workspace/03.process/0004-git.md) — 실무 축약형 브랜치 보호 및 승격 흐름
- `defines`: [PRODUCT.md](../../../PRODUCT.md) — 공개 블로그 범위, 로케일 격리, SEO/AEO 및 AdSense 제품 계약
- `operates`: [GDE-0002](../01.guides/0002-web-implementation-and-content-pipeline.md) — 정제 로더·검색·SEO·컴포넌트 구현 절차
- `operates`: [RUN-0003](../03.runbooks/0003-deploy.md) — 배포 전 감사·아카이브 해시 검증·라이브 스모크 절차
- `verifies`: [검증 Runbook](../../00.workspace/04.quality/0001-validation.md) — 로컬 경계·문서·테스트 검증 명령

### 외부 근거

규범 표현만 RFC 2119와 RFC 8174(BCP 14)를 따릅니다.
