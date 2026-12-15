---
title: "사이트 스크립트 공유 구현"
version: "1.4.0"
type: "common/service-readme"
status: "active"
owner: "backend-implementer"
updated: "2026-12-15"
---

# 사이트 스크립트 공유 구현

## Service

### Purpose

웹 빌드 생성기가 가져오는 내부 도우미를 보관합니다. `utils.mjs`의 `getSiteConfig`와
`getDefaultLanguage`를 통해 설정 조회를 공유합니다.

사이트 스크립트 내부의 가벼운 공통 구현과 호출자 관계를 안내합니다. 애플리케이션 런타임,
React 구성요소와 저장소 전체 거버넌스 도우미는 각 소유 경로에서 관리합니다.
새 CLI는 현재 실제 폴더인 `build/`, `validate/`, `test/`에 둡니다.

### Interfaces

| 직계 항목                             | 찾을 내용                                          |
| :------------------------------------ | :------------------------------------------------- |
| [utils.mjs](./utils.mjs)              | 설정 조회 공유                                     |
| checked-classification-assignment.mjs | 실제 입력 루트와 원천 해시를 확인한 분류 배정 투영 |

Related Documents:

- [웹 자동화](../README.md)
- [빌드 호출자](../build/README.md)
- [패키지 명령](../../package.json)

## Usage

### Prerequisites

Node.js 26 이상이 필요하며, 기준은 `package.json`의 `engines.node`(`>=26`)와 저장소 루트의 `.nvmrc`(`26`)입니다. 이 폴더의 `.mjs` 모듈은 단독 CLI가 아니라 `build/`의 생성기와 서버의 `src/lib/content/public-classification.ts`가 가져와 쓰는 가져오기 전용 구현입니다.

`checked-classification-assignment.mjs`는 빌드 생성기와 서버의
`src/lib/content/public-classification.ts`가 공유하는 입력 검증 경계입니다.
현재 입력 루트에서 확인한 배정만 공개 분류로 투영하며, 원천 본문이나 내부 배정 정보를
공개 필드에 추가하지 않습니다. 이 모듈의 실제 소비는 콘텐츠 분류 단위 검사와
프로덕션 빌드에서 확인합니다.

### Selected Start

수정 전에 아래 Local Constraints에서 현재 소유자와 작업 경계를 확인합니다.

Local Constraints:

1. 먼저 `rg`로 가져오는 빌드 스크립트를 확인합니다.
2. 새 도우미가 사이트 스크립트 내부에서만 쓰이는지 확인하고 런타임 구현이면 `src/`로 인계합니다.
3. 설정 조회 변경은 기본 TOML과 생성 SEO·OG 출력, 관련 생성기를 함께 검토합니다.
4. 변경 뒤 관련 생성기와 `npm run test:unit`을 실행합니다.

## Checks

### Readiness

변경 뒤 이 모듈을 가져오는 관련 생성기를 실행하고, 저장소 루트에서 `npm run test:unit`으로 가져오는 쪽의 회귀를 확인합니다. `checked-classification-assignment.mjs`의 실제 소비는 콘텐츠 분류 단위 검사와 프로덕션 빌드에서 확인합니다. 모든 검사는 종료 코드 0으로 끝나야 통과입니다.

### Failure Handling

이 폴더의 소유자는 `backend-implementer`입니다(frontmatter 기준). 확인할 대상은 이 모듈을 가져오는 생성기의 실패 출력과 Checks의 사용 감사 결과입니다. 점검이 실패했는데 수정이 이 폴더의 범위를 벗어나야 하거나 필요한 승인이 없으면 작업을 멈추고 운영자에게 확인합니다. 운영자의 기록된 답변이 있을 때만 재개하며, 실제 명령과 결과는 실패와 실행하지 않은 검사까지 소유 Task에 기록합니다.
