---
title: "작업 시스템 구조 안내"
version: "2.4.0"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-31"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 작업 시스템 구조 안내

## 문서 개요

### 목적과 독자

개발, 검증, 문서 권위, 에이전트 작업환경으로 이루어진 작업 시스템과 구현 완료된 `buenhyden.github.io`
웹 애플리케이션의 지속적인 기준선 구조 설명 및 결정을 안내합니다.
아직 구현하지 않은 설계는 그것을 만드는 [변경 묶음](../../03.specs/README.md)의 `design.md`에 둡니다. 구현하면
[수명주기 정책](../03.process/0002-document-lifecycle.md#architecture-promotion)에 따라 이곳의 설명으로 옮깁니다.

### 책임과 적용 범위

이 경로의 문서와 직접 자식을 안내합니다. 구조 결정의 기준과 절차는
[구조 정책](../03.process/0005-architecture.md), 요구는 [Stage 01](../../01.requirements/README.md)이 소유합니다.

## 내용 계약

### 입력과 전제

이 폴더의 현재 파일과 아래 Owners에 연결한 소유 문서가 기준입니다. 따로 준비할 것은 없습니다.

### 본문과 규칙

#### Current Contents

##### Paths

| Path                                            | Purpose                                                                                                   |
| :---------------------------------------------- | :-------------------------------------------------------------------------------------------------------- |
| [01.descriptions/](./01.descriptions/README.md) | 작업 시스템(`WS-AD-0001`~`0004`) 및 구현된 `buenhyden.github.io` 웹 기준선(`WS-AD-0005`~`0006`) 설명 색인 |
| [02.decisions/](./02.decisions/README.md)       | 작업 시스템과 구현된 사이트의 결정(`WS-ADR-0001`~`0005`) 색인                                             |
| [03.diagrams/](./03.diagrams/)                  | `docs/00.workspace/`의 문서가 보여 주는 다이어그램 SVG                                                    |

Diagrams:

그림의 원본은 각 문서의 Mermaid 주석이고, 자리와 모양은 [문서 정책](../03.process/0003-documentation.md#diagram-rules)이 정합니다.

| Diagram                          | 보여 주는 것                             | 문서          | 절                       |
| :------------------------------- | :--------------------------------------- | :------------ | :----------------------- |
| `workspace-intake-lanes.svg`     | 사이트 변경과 발행 PR이 들어오는 두 갈래 | `WS-AD-0001`  | 실행·수명주기 관점       |
| `agent-provider-projections.svg` | 공통 원본에서 제공자 파일과 훅까지       | `WS-AD-0002`  | 구성 요소와 인터페이스   |
| `document-lifecycle.svg`         | 문서가 생기고 물러나는 순서              | `WS-AD-0003`  | 실행·수명주기 관점       |
| `branch-and-release-flow.svg`    | 브랜치, 배포, 릴리스의 흐름              | `WS-AD-0004`  | 실행·수명주기 관점       |
| `site-routing-map.svg`           | 사이트의 주소와 이어지는 길              | `WS-AD-0005`  | 구성 요소와 인터페이스   |
| `web-application-layers.svg`     | 웹 앱을 이루는 층                        | `WS-AD-0005`  | 구성 요소와 인터페이스   |
| `build-inputs-and-outputs.svg`   | 빌드가 읽고 쓰는 것                      | `WS-AD-0006`  | 제어 평면 및 시스템 경계 |
| `content-classification.svg`     | 글의 주제, 갈래, 시리즈, 태그의 관계     | `WS-AD-0006`  | 구성 요소와 인터페이스   |
| `content-delivery-pipeline.svg`  | 발행 PR에서 배포 확인까지의 순서         | `WS-AD-0006`  | 실행·수명주기 관점       |
| `approved-document-revision.svg` | 승인된 문서를 고칠 때 바뀌는 상태        | `WS-PRC-0002` | Maintenance              |

Retired Documents:

구현 전 설계를 따로 두던 단계 02는 2026-12-31에 끝났습니다. 그 단계의 번호는 다시 쓰지 않습니다.

| Artifact ID   | Disposition          | Current Owner                                                               | Notes                                                                                                                                         |
| :------------ | :------------------- | :-------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------- |
| PROD-AD-0006  | retired (2026-12-31) | `WS-AD-0004`, `WS-AD-0005`, `WS-AD-0006`, [PRODUCT.md](../../../PRODUCT.md) | 편집 노트북 제품의 구조. 구현된 구조는 기준선 설명에 이미 있어, 디자인 시스템을 패키지로 받는 까닭만 `WS-AD-0005`로 옮김 (`git-history-only`) |
| PROD-ADR-0102 | retired (2026-12-18) | `hy-business.web` (별도 비공개 저장소)                                      | 선택형 반응 API(`api/`)를 `hy-business.web`으로 분리 이관함에 따라 이 저장소에서 종료됨 (`git-history-only`)                                  |
| PROD-ADR-0006 | retired (2026-12-31) | 없음                                                                        | 코딩 테스트 영역을 끝낸 기록. 다루던 폴더와 주소가 모두 없어져 옮긴 내용이 없음 (`git-history-only`)                                          |
| PROD-ADR-0067 | retired (2026-12-31) | `WS-ADR-0004`                                                               | 승인된 커밋에서 다시 빌드하고 이전 결과물을 배포하지 않는다는 결정 (`git-history-only`)                                                       |
| PROD-ADR-0081 | retired (2026-12-31) | `WS-ADR-0005`                                                               | 주제를 글 주소에 넣지 않고 없어진 주소는 404로 둔다는 결정. 지금과 다른 `/posts/` 주소와 렌더링 설명은 옮기지 않음 (`git-history-only`)       |
| PROD-ADR-0103 | retired (2026-12-18) | `hy-business.web` (별도 비공개 저장소)                                      | 사업 사이트(`business-content/`, `config/business/`)를 `hy-business.web`으로 분리 이관함에 따라 이 저장소에서 종료됨 (`git-history-only`)     |

##### Owners

설명과 결정은 `WS-AD-####`, `WS-ADR-####` 번호를 씁니다.

- [워크스페이스 기준 안내](../README.md)

## 적용과 확인

### 적용 방법

구조를 바꾸기 전에 [구조 정책](../03.process/0005-architecture.md)에서 결정 기준을 확인합니다.

- [아키텍처 설명](./01.descriptions/README.md)
- [아키텍처 결정](./02.decisions/README.md)

### 확인 기준

`node scripts/validation/validate-document-profiles.mjs --check`와
`node scripts/validation/validate-document-index-parity.mjs`가 하위 폴더별 디렉터리 인자(`--architecture-description-directory`, `--adr-directory`)를 받아 형식, 식별자, 색인 정합성을 검사합니다.

## 관계와 출처

### 관련 문서

함께 읽을 문서는 위의 Owners와 적용 방법에서 연결합니다.

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
