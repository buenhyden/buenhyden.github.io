---
title: "사이트 자동화"
version: "3.1.5"
type: "common/service-readme"
status: "active"
owner: "backend-implementer"
updated: "2026-12-31"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 사이트 자동화

## 문서 개요

### 목적과 독자

이 저장소의 정적 블로그를 준비하고 검증하는 자동화의 진입점입니다. 빌드 전 미디어 매니페스트 생성,
설정 계약 검증, 정적 SEO·검색 색인 생성, 정적 내보내기 감사, 테스트 서버, 문서·에이전트 거버넌스
검사와 공급자 투영 생성기가 여기에 있습니다. 실제 실행 동작은 루트 `package.json`의 명령과 각 진입점이 결정합니다.

공개 출력은 `content/`의 게시본에서만 만들어지며 초안이나 비공개 자료가 새면 안 됩니다.
초안 작성 도구는 이 저장소에 두지 않습니다.

### 책임과 적용 범위

이 폴더의 직접 자식과 쓰는 법을 안내합니다. 규칙과 승인은 연결한 정책이 소유합니다.

## 내용 계약

### 입력과 전제

Node.js가 필요하며, 판본은 `.nvmrc`와 `package.json`의 `engines.node`가 정합니다.
의존성은 저장소 루트에서 `npm ci`로 설치하고, 명령은 저장소 루트에서 `npm run <name>`으로
실행합니다. 브라우저 검증에는 Chromium이 필요합니다.

### 본문과 규칙

#### Service

##### Interfaces

| 직계 항목                    | 찾을 내용                                                                                                                         |
| :--------------------------- | :-------------------------------------------------------------------------------------------------------------------------------- |
| [audit/](./audit/)           | `out/` 정적 내보내기 감사 스크립트                                                                                                |
| [content/](./content/)       | 빌드 전 정적 RSS·Sitemap·Robots·KO/EN 검색 색인 생성기, 빌드 후 영어 페이지 언어 표시                                             |
| [media/](./media/)           | `public/images/` 기반 `src/generated/image-manifest.json` 생성기                                                                  |
| [validate/](./validate/)     | 설정 계약·초안 차단·저장소 구조·내보내기 비교·공개 문구 검증                                                                      |
| [test/](./test/README.md)    | 정적 내보내기 테스트 서버(`serve-static-out.mjs`)                                                                                 |
| [lib/](./lib/)               | 가져오기 전용 공유 구현: 문서(`docs`), 런타임(`runtime`), Git(`git`), QA(`qa`), 작업공간(`workspace`)                             |
| [validation/](./validation/) | 문서 프로필·색인·패키지 일관성·교차 링크·공개 경계·에이전트 검사기                                                                |
| [setup/](./setup/)           | 에이전트 공급자 투영·Skill 링크 생성                                                                                              |
| [ops/](./ops/)               | 에이전트 Hook 런타임·작업 공간 기억·세션 기록 켜기와 만료 정리·템플릿 개선점 등록 기록·전역 Git Hook 연결·크로스플랫폼 Husky 설치 |
| [AGENTS.md](./AGENTS.md)     | 에이전트용 작업 루트 진입                                                                                                         |

#### Failure Handling

이 폴더의 소유자는 `backend-implementer`입니다(frontmatter 기준). 확인할 대상은 확인 기준에 적은 명령의 종료 코드와
각 생성기·검증기의 실패 출력입니다. 검사 중에는 추적된 원본을 재생성하지 않으므로
실패해도 원본은 바뀌지 않은 채 남습니다. 수정이 이 폴더의 범위를 벗어나야 하거나 필요한 승인이 없으면
작업을 멈추고 운영자에게 확인합니다.

## 적용과 확인

### 적용 방법

수정 전에 아래 Local Constraints에서 현재 소유자와 작업 경계를 확인합니다.

Local Constraints:

1. `package.json`과 실제 가져오기 관계에서 명령과 호출자를 확인합니다.
2. 공유 구현은 `lib/`, 실행 진입점은 해당 책임 폴더에 둡니다.
3. 테스트는 임시 입력·출력 루트를 쓰고 추적된 원본을 재생성하지 않습니다.
4. 비밀값·배포 토큰·자격증명은 문서·테스트·로그·생성 출력에 노출하지 않습니다.

### 확인 기준

아래 명령은 관련 구현이 바뀔 때 작업 범위에 맞춰 선택하며, 여기에 나열된 명령은 실행 결과가 아닙니다.

```bash
npm run typecheck
npm run test:unit
npm run test:integration
npm run test:contracts
npm run validate:config-contracts
npm run verify:export
```

## 관계와 출처

### 관련 문서

- [패키지 명령](../package.json)
- [테스트](../tests/README.md)
- [설정](../config/README.md)

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
