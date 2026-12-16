---
title: "웹 내보내기와 전달 검증"
version: "1.5.0"
type: "common/service-readme"
status: "active"
owner: "backend-implementer"
updated: "2026-12-15"
---

# 웹 내보내기와 전달 검증

## Service

### Purpose

사이트의 내보내기·전달 파일, 빌드 식별자, 분류 경로와 공개 문구를 검사합니다.
게시본 검사는 `scripts/validate/content/`, 원본 이미지 검사는 `scripts/validate/images/`가 맡습니다.

패키지의 검증 진입점과 내부 검사 도우미, 호출자·테스트 경계를 안내합니다. 빌드 생성·초안 생성·테스트 서버·
공개 승인·Hook 동작은 각 소유자가 맡으며 README가 형식이나 실패 의미를 재정의하지 않습니다.

### Interfaces

| 직계 항목                                                                  | 찾을 내용                                   |
| :------------------------------------------------------------------------- | :------------------------------------------ |
| [validate-deployment-provenance.mjs](./validate-deployment-provenance.mjs) | 내보내기 manifest의 원본·빌더 출처 검사     |
| [validate-export-links.mjs](./validate-export-links.mjs)                   | 내보내기 링크·비공개 경계와 선택 집합 검사  |
| [export-file.mjs](./export-file.mjs)                                       | 내보내기 파일의 안전한 읽기                 |
| [export-profile.mjs](./export-profile.mjs)                                 | 원고·경로·검색 선택 집합 대조               |
| [export-projection.mjs](./export-projection.mjs)                           | sitemap·언어·이미지 투영의 제한적 대조      |
| [validate-html-signature.mjs](./validate-html-signature.mjs)               | 내보낸 HTML 서명·SHA·언어 식별자 검사       |
| [validate-public-copy.mjs](./validate-public-copy.mjs)                     | 앱·구성요소·설정의 공개 금지 문구 검사      |
| [validate-taxonomy-slugs.mjs](./validate-taxonomy-slugs.mjs)               | 생성 분류 색인과 내보내기 slug 검사         |
| [validate-theme-symmetry.mjs](./validate-theme-symmetry.mjs)               | 밝은·어두운 테마 토큰의 참조 기반 대칭 검사 |
| [validate-thumbnail-delivery.mjs](./validate-thumbnail-delivery.mjs)       | 현재 승인 등록의 전달 파일·디코드·비율 검사 |

Related Documents:

- [사이트 자동화](../../README.md)
- [검증 명령](../../../package.json)
- [빌드 산출물](../../build/README.md)
- [테스트 서버](../../test/README.md)

## Usage

### Prerequisites

Node.js 26 이상이 필요하며, 기준은 `package.json`의 `engines.node`(`>=26`)와 저장소 루트의 `.nvmrc`(`26`)입니다. 검증기는 `.mjs` 모듈이며 `package.json`의 `verify:*`·`validate:*` 명령이나 품질 실행기가 호출합니다. 내보내기 검사는 먼저 빌드·내보내기가 끝난 `out/` 산출물을 입력으로 합니다.

이 폴더의 검증기는 내보낸 산출물과 앱·구성요소·설정을 읽어 검사하며, 내보내기 링크·비공개 경계 검사(`validate-export-links.mjs`)와 공개 금지 문구 검사(`validate-public-copy.mjs`)로 공개 출력의 경계를 확인합니다. 내보내기 파일은 `export-file.mjs`로 안전하게 읽습니다. 비밀값·배포 토큰·자격증명은 문서·테스트·로그·생성 출력에 노출하지 않습니다([README.md](../../README.md)).

### Selected Start

수정 전에 아래 Local Constraints에서 현재 소유자와 작업 경계를 확인합니다.

Local Constraints:

1. 패키지 명령, 부모 README와 품질 실행기의 호출 흐름을 읽습니다.
2. 검증 동작 변경은 관련 단위 테스트와 내보내기 워크플로도 확인합니다.
3. 이미지 원본 예산은 사이트 원본 도구에서 바꾸고 패키지 `verify:export` 연결을 유지합니다.
4. 분류 경로 검증 변경은 선행 분류 색인 생성과 산출물 경로를 함께 확인합니다.

## Checks

### Readiness

현재 승인 등록의 원본과 실제 참조 자산을 검사합니다. 원본의 경계·SHA-256·권리·의미
참조·중복 정체성 검사는 생산자가 맡으며 전달 검사는 생성된 파일의 존재·디코드·비율과
메타데이터 경계를 확인합니다. 빈 승인 목록 자체는 정상 입력이지만 검색 결과가 있는
입력에서는 각 결과의 적격 미디어를 별도로 요구합니다. 검색 생성기가 같은 문서·언어의
선택과 전달을 검사하며 미디어가 없으면 실패합니다. 보존 목록을 강제로 채우지 않습니다.
빌드 전 누락과 변환 실패를 런타임 대체로 숨기지 않습니다. 공개 객체는 검사된 여섯 필드
또는 선택적 화면의 null이며 `ResolvedThumbnail.fallbacks`와 옛 catalogue 별칭은 사용하지 않습니다.

검증 대상 선택:

- `validate-deployment-provenance.mjs`: manifest의 원본·빌더 식별자; `verify:provenance`가 호출합니다.
- `validate-html-signature.mjs`: HTML 서명·원본 SHA·언어 식별자; `verify:html-signature`가 호출합니다.
- `validate-export-links.mjs`: 산출물의 내부 링크와 비공개 경계를 검사합니다. `validate:internal-links`와 `verify:export`가 호출하며 `--profile development|production`을 지정하면 원고·경로·검색·sitemap·언어 및 이미지 참조도 부분 대조합니다. 프로필을 생략하면 발행 집합 검사는 NOT_RUN입니다. RSC 내용·자산 권리와 전체 집합·앱 경로 전량은 별도 검사합니다.
- `validate-public-copy.mjs`: 앱·구성요소·설정의 공개 금지 문구; `validate:public-copy`와 품질 실행기가 호출합니다.
- `validate-taxonomy-slugs.mjs`: 생성 분류 색인·내보내기 경로; `validate:taxonomy-slugs`와 품질 실행기가 호출합니다.
- `validate-thumbnail-delivery.mjs`: 현재 승인 등록의 로컬 전달·디코드·비율; 준비 단계와 패키지 테스트가 호출합니다.
- `validate-theme-symmetry.mjs`: 참조를 고려한 밝은·어두운 테마 의미 토큰; `validate:theme-symmetry`와 전체 품질 검사가 호출합니다.

현재 로컬 전달 검사는 구현되어 있습니다. 원본 일치만으로 배포된 파일을 입증하지 않으며,
실제 배포 주소에서 각 레지스트리 `src`의 응답 미디어 타입·0보다 큰 길이를 확인한 결과는
별도의 출시 검증 증거입니다. 로컬 준비 단계 통과를 실제 배포 성공으로 표현하지 않습니다.

### Failure Handling

이 폴더의 소유자는 `backend-implementer`입니다(frontmatter 기준). 검증기가 실패하면 해당 `verify:*`·`validate:*` 명령의 종료 코드와 실패 출력을 기록하고, 프로필을 생략한 내보내기 링크 검사의 발행 집합 검사는 NOT_RUN으로 구분해 보고합니다. 로컬 준비 단계의 통과를 실제 배포 성공으로 보고하지 않습니다. 점검이 실패했는데 수정이 이 폴더의 범위를 벗어나야 하거나 필요한 승인이 없으면 작업을 멈추고 운영자에게 확인합니다. 운영자의 기록된 답변이 있을 때만 재개하며, 실제 명령과 결과는 실패와 실행하지 않은 검사까지 소유 Task에 기록합니다.
