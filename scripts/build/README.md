---
title: "웹 빌드와 산출물 생성"
version: "1.5.0"
type: "common/service-readme"
status: "active"
owner: "backend-implementer"
updated: "2026-12-15"
---

# 웹 빌드와 산출물 생성

## Service

### Purpose

개발·빌드·CI·정적 내보내기 검증 전에 필요한 경로·검색·분류·SEO·OG·이미지·글꼴·
빌드 출처 산출물을 만드는 진입점입니다. 실행 순서는 패키지와 `preflight.mjs`가 소유하며
README에 별도 실행 목록을 유지하지 않습니다.

준비 실행기, 콘텐츠 프로필 실행과 생성 산출물·호출자·최신성 경계를 안내합니다.
콘텐츠 검증·초안 생산·브라우저 서버·앱 화면은 각 소유 경로에서 관리합니다.
공통 발견 정책은 검색·분류·SEO의 포함·정렬 결정을 공유합니다.

### Interfaces

| 직계 항목                                                                                | 찾을 내용                                         |
| :--------------------------------------------------------------------------------------- | :------------------------------------------------ |
| [content-asset-scope.mjs](./content-asset-scope.mjs)                                     | 선택된 공개 문서가 소비하는 미디어 원본 범위 계산 |
| [current-media-registrations.json](./current-media-registrations.json)                   | 현재 승인된 대표 미디어 입력                      |
| [current-media-registrations.mjs](./current-media-registrations.mjs)                     | 등록 정체성·원본 해시·권리·디코드 검사            |
| [discovery-index-policy.mjs](./discovery-index-policy.mjs)                               | 발견 색인의 공용 포함·정렬 결정                   |
| [generate-build-manifest.mjs](./generate-build-manifest.mjs)                             | 빌드 원본·출력 식별자 생성                        |
| [generate-font-subsets.mjs](./generate-font-subsets.mjs)                                 | 공개 문자열로 브라우저 글꼴 생성·검사             |
| [generate-localized-route-availability.mjs](./generate-localized-route-availability.mjs) | 언어별 경로 가용성 생성                           |
| [generate-og-images.mjs](./generate-og-images.mjs)                                       | 공개 콘텐츠의 OG 이미지 생성                      |
| [generate-route-map.mjs](./generate-route-map.mjs)                                       | 경로 색인 생성·최신성 검사                        |
| [generate-search-index.mjs](./generate-search-index.mjs)                                 | 두 언어 검색 색인 생성                            |
| [generate-seo.mjs](./generate-seo.mjs)                                                   | sitemap·robots 생성                               |
| [generate-taxonomy-index.mjs](./generate-taxonomy-index.mjs)                             | 분류 색인 생성·최신성 검사                        |
| [generate-thumbnail-registry.mjs](./generate-thumbnail-registry.mjs)                     | 승인 등록과 사전을 웹 레지스트리에 투영           |
| [html-signature.mjs](./html-signature.mjs)                                               | 공유 HTML 서명 상수                               |
| [og-cache.mjs](./og-cache.mjs)                                                           | 같은 작업 안의 프로필 간 OG PNG 재사용            |
| [optimize-images.mjs](./optimize-images.mjs)                                             | 공개 이미지 파생 파일 생성                        |
| [preflight.mjs](./preflight.mjs)                                                         | 빌드 준비 산출물의 실행 순서                      |
| [process-content-images.mjs](./process-content-images.mjs)                               | 콘텐츠 미디어 정규화                              |
| [run-content-profile.mjs](./run-content-profile.mjs)                                     | 프로필 확인·격리 작업공간·출력 인계               |
| [site-asset-scope.mjs](./site-asset-scope.mjs)                                           | 설정·원고·승인 등록의 사이트 자산 선정            |
| [sync-public-assets.mjs](./sync-public-assets.mjs)                                       | 이미지·정적 원본을 공개 경로에 복사               |

공개 데이터와 전달 순서:

검색 생성기는 `section`, `contentKind`, `contentSubkind`와
정규화된 `date`와 검증된 여섯 필드의 대표 미디어를 하나의 두 언어 색인에 투영합니다.
같은 선택 문서·언어·정규 주소로 미디어를 연결하며 중복·다른 문서·불안전 경로·전달 파일
누락이나 디코드/치수 실패는 색인 생성을 중단합니다. 모든 결과에 적격 이미지가 필요하고
현재 허용된 개별 이미지 부재 예외는 없습니다. 비공개 등록·권리·원천 필드는 넣지 않습니다.
검색 페이지가 유일한 검색 화면이며 종료된 모달과 별도의 헤더 진입점을 유지하지 않습니다.

`current-media-registrations.json`은 원본 정체성·원본 해시·권리·의미 참조를 갖춘 현재
승인 입력입니다. 정확한 입력 등록과 검색 전용 영역·형식 공통 등록을 구분하며 현재
공통 25개는 실제 소유자 근거·시각 채택 결정에 묶입니다. `generate-thumbnail-registry.mjs`가
원본을 디코드하고 승인 행만 웹 레지스트리로 연결합니다. 보존 목록 29개를
자동 등록하지 않으며 정사각형 치수나 목록의 고정 개수를 새 등록 조건으로 쓰지 않습니다.
자산 복사는 실제 원고 참조·설정·manifest 아이콘·승인 등록에 필요한 원본만 전달합니다.
복사 후 최적화 순서를 유지해야 레지스트리가 가리키는 WebP가 존재합니다.
옛 catalogue·평면 별칭과 원본 README는 공개 전달 대상에서 제외합니다.
분류 사전에서 파생한 형식·지식 영역 목록은 `src/generated/thumbnail-taxonomy.json`으로
함께 생성하며 `--check`가 레지스트리와 같이 최신 여부를 검사합니다.
생성된 공개 파일을 직접 편집하지 않고 원본·스크립트·테스트의 소유자를 수정합니다.

이미지 최적화기는 공개 폴더의 선택된 PNG/JPEG를 WebP(설정 시 AVIF)로 변환합니다.
프로필을 명시해 `BLOG_ENV=development node scripts/build/optimize-images.mjs`를
저장소 루트에서 실행하거나
`npm run preflight`로 앞선 자산 복사와 함께 실행합니다. 변환·검증·
캐시 기록 중 하나라도 실패하면 명령은 0이 아닌 상태로 끝나며 이후 전달·내보내기를
진행하지 않습니다. 실패 메시지와 원본을 확인한 뒤 다시 실행하세요.

완료 기록은 `.image-optimization-cache/<공개 폴더 키>/manifest.json`에
보관합니다. 이 개인용 캐시는 프로필 입력·공개 폴더·내보내기에 복사되지 않으며,
원본 바이트와 변환 설정·인코더 버전·완전히 디코드한 결과가 모두 일치할 때만
재사용합니다. 기록이 없는데 같은 이름의 WebP/AVIF가 있으면 작성된 파일일 수 있어
덮어쓰지 않습니다. 새 출력도 공개 전에 미완료 소유권 기록을 먼저 저장합니다.
이 기록 저장이 실패하면 새 대상은 공개되지 않으며 같은 폴더에서 재시도할 수 있습니다.
출처를 모르는 대상 파일을 삭제하거나 기존 파일을 최적화기 소유로 추정하지 마세요.
로컬 경로 검사에는 같은 사용자에 의한 검사 직후의 파일 교체까지 막는 보장이 없습니다.

기존 기록으로 소유권이 확인된 대상을 다시 만드는 동안에는 먼저 해당 기록을 미완료로
표시합니다. 출력 교체 뒤 기록 저장이 실패해도 이전 완료 기록으로 재사용하지 않으며,
같은 폴더에서 다시 변환할 수 있습니다. 기존 완료 기록에 미완료 표시가 없으면
종전과 같이 완료 상태로 읽습니다.

경로 이동 등으로 현재 폴더의 기록은 없지만 이전 폴더의 개인 캐시 기록이 남아 있으면,
이전 키와 생성물의 출처를 확인한 운영자가 다음 복구 명령을 명시적으로 실행할 수 있습니다.

```bash
BLOG_ENV=development node scripts/build/optimize-images.mjs --recover-from-root '<확인한 이전 64자리 키>'
```

복구는 이전 manifest, 현재 원본·출력 해시, 변환 설정·인코더, 완전한 디코딩을 모두
대조한 뒤 현재 폴더의 개인 소유권 기록만 저장합니다. 공개 파일을 변환·교체·삭제하지
않습니다. 이전 기록도 유지하며, 일치하지 않으면 기록을 저장하지 않고 실패합니다.
그 뒤 일반 preflight 또는 dev 명령을 다시 실행합니다. 이전 기록이 없거나 검증에
실패하면 소유권을 자동 추정하지 말고 원본만으로 새 격리 공개 폴더를 재구축합니다.
복구 명령은 다른 작업이 공개 폴더·캐시를 쓰지 않는 시점에 실행합니다.

OG 생성기는 공개 콘텐츠·경로 색인·글꼴·테마를, 글꼴 생성기는 공개 문구와 TTF를 읽습니다.
콘텐츠 미디어는 `public/media/`, 검색·분류는 공개 JSON, SEO는 sitemap·robots,
빌드 manifest는 공개 파일·Git 식별자를 입력으로 생성합니다.

Related Documents:

- [웹 자동화](../README.md)
- [명령과 호출 순서](../../package.json)
- [경로 색인 최신성](../../.husky/pre-commit)
- [이미지 원본 도구](../README.md)
- [원본 테스트](../../tests/README.md)

## Usage

### Prerequisites

Node.js 26 이상이 필요하며, 기준은 `package.json`의 `engines.node`(`>=26`)와 저장소 루트의 `.nvmrc`(`26`)입니다. 생성기는 `.mjs` 모듈이며 `package.json`의 `preflight`, `build`, `build:ci`, `build:manifest`, `generate:*` 명령과 `preflight.mjs`가 호출합니다. 이미지 최적화에는 `sharp`(`^0.35.5`)를 사용하며, 명령은 저장소 루트에서 `npm run <이름>` 형식이나 저장소 루트의 `npm run <이름>` 형식으로 실행합니다.

프로필별 작업공간:

`build`·`build:ci`는 `run-content-profile.mjs --profile production -- <cmd>`, 개발은
`--profile development --in-place`를 사용합니다. 격리 실행은 다음 경계를 유지합니다.

1. 상위 `BLOG_ENV`와 충돌하는 프로필, 저장소 콘텐츠가 아닌 `CONTENT_ROOT`, 금지·누락·
   허용된 경로를 벗어난 입력은 실행 전에 종료 코드 2로 거부합니다. 저장소 밖 콘텐츠 루트 재정의는 지원하지 않습니다.
2. 실제 저장소에서 같은 환경으로 콘텐츠 계약을 읽기 전용 검사합니다. 가상 작업공간에는
   원본 저장소의 루트가 없으므로 이 단계가 출처 관계·원천 Git 객체·현재 원고 해시를
   확인하며 실패하면 작업공간을 만들지 않습니다. 공개 복사 사전에서 active/intent/legacy
   출처 관계와 비공개 배정을 제거하고 원고별 검증된 공개 사실만 전달합니다.
3. `RUN_INPUTS`의 정확한 입력을 새 `.profile-runs/<profile>-XXXXXX/`로 복사하고
   `node_modules`를 연결합니다. 경로 색인 형식에 필요한 루트 `.prettierrc.json`도 포함합니다.
4. 작업공간 저장소 루트에서 준비 실행기와 본 명령을 차례로 실행합니다.
   `CONTENT_PROFILE_MANIFEST`의 통과 결과와 `contentHash`가 입력과 일치할 때만
   준비 실행기의 콘텐츠 계약 단계를 대체합니다. 그 외에는 실제 검사를 수행합니다.
5. 필수 출력이나 빌드 `out/`이 없으면 실패합니다. 성공 시 운영 `out/` 또는
   개발 `out-development/`만 교체하고 작업공간은 `manifest.json`으로 축소합니다.

manifest는 `profile`, `sourceSha`, `dirty`, `checks`, 입력·출력 해시와 선택된 경로
(`C` 경로 색인, `P` 프로필 선택)을 기록하며 타임스탬프가 없습니다.
`--in-place`는 개발 프로필만 허용합니다. 격리 단계 2–5를 건너뛰고 실제 저장소 루트에서
`BLOG_ENV=development`로 준비 실행기와 명령을 수행합니다. 기존 `CONTENT_ROOT`와
실제 편집의 빠른 반영을 유지하며 경로·썸네일 레지스트리는 내용이 바뀔 때만 다시 쓰고
공개 산출물은 무시된 출력에 생성합니다.

### Selected Start

수정 전에 아래 Local Constraints에서 현재 소유자와 작업 경계를 확인합니다.

Local Constraints:

1. 부모 README와 패키지 명령에서 폴더·호출자를 확인한 뒤 새 생성기와 기존 산출물의 중복을 `rg`로 조사합니다.
2. 입력·출력·호출자·생성 최신성 책임을 함께 갱신합니다. 다른 검증기가 읽는 경로·분류·SEO 출력은 그 소비자도 확인합니다.
3. 영향에 따라 `preflight`, 단일 생성기, `validate:taxonomy-slugs`, `verify:route-map`과 사용 감사를 선택합니다.
4. 경로 색인은 `--write`로 생성하고 `--check`로 검사합니다. Hook은 최신성만 검사합니다.
5. 대표 미디어는 현재 승인 입력을 검사해 생성합니다. 원본 보관과 공개 전달을 구분하며
   원천 Markdown이나 분류를 이미지 선택에 맞춰 바꾸지 않습니다.
6. 기존 호환 이미지 제거는 모든 참조가 없어지고 원본·전달·내보내기·실제 출처 검증이 통과한 뒤 수행합니다.

생성 명령 선택:

저장소 루트에서 `npm run preflight`로 준비 출력을,
`npm run build:manifest`로 출처 manifest를 생성합니다. 공개 문구 변경은
`npm run generate:font-subsets`를 사용하며 개발 서버는 저장소 루트의
`npm run dev`로 실행합니다. 각 명령의 쓰기 범위는 해당 실행 파일에서 확인합니다.

## Checks

### Readiness

실행과 검증 명령:

아래 명령은 관련 원본·구현이 바뀔 때 작업 범위에 맞춰 선택합니다.
문서만 고친 경우에는 문서·링크 검사를 사용하며, 여기에 나열된 명령은 실행 결과가 아닙니다.

```bash
node scripts/build/generate-thumbnail-registry.mjs --emit
node scripts/build/generate-thumbnail-registry.mjs --check
```

### Failure Handling

이 폴더의 소유자는 `backend-implementer`입니다(frontmatter 기준). 확인할 대상은 생성 명령의 종료 코드와 필수 출력(`out/` 또는 `out-development/`)의 존재 여부이며, 격리 실행에서 필수 출력이나 빌드 `out/`이 없으면 실행이 실패합니다. 실패한 격리 작업공간(`.profile-runs/`)은 진단용으로 남고 `failed.json`에 재개 시점과 삭제 조건을 기록합니다. 원인을 확인한 뒤 같은 profile로 다시 실행하며, 그 profile의 다음 성공 실행이 이전에 끝난 실행(실패 표시나 receipt만 남은 실행)을 지웁니다. 표시가 없는 작업공간은 진행 중일 수 있으므로 지우지 않습니다. 이미지 최적화 기록의 복구는 위 Inputs and Outputs의 복구 명령 절차를 따르며 운영자가 명시적으로 실행합니다. 점검이 실패했는데 수정이 이 폴더의 범위를 벗어나야 하거나 필요한 승인이 없으면 작업을 멈추고 운영자에게 확인합니다. 운영자의 기록된 답변이 있을 때만 재개하며, 실제 명령과 결과는 실패와 실행하지 않은 검사까지 소유 Task에 기록합니다.
