---
title: "거버넌스 문서"
version: "2.1.0"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-23"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 거버넌스 문서

## 문서 개요

### 목적과 독자

공개 블로그를 만들고, 검토하고, 새로 디자인하고, 배포하기 위한 거버넌스와 SDLC 문서의 단계별 진입점입니다.
각 산출물의 본문은 해당 단계가 소유하고, 사람과 에이전트가 함께 지키는 업무 기준은 `00.workspace`, 에이전트 실행
정책은 [에이전트 라우터](../.agents/README.md), 정확한 형식은 Stage 99가 소유합니다.

### 책임과 적용 범위

요구사항, 구조와 결정, 명세와 실행 증거, 운영, 참조, 템플릿을 안내합니다. 사이트 코드는 `src/`, 게시 글은
`content/`, 설정은 `config/`에 남습니다.

## 내용 계약

### 입력과 전제

이 폴더의 현재 파일과 아래 Owners에 연결한 소유 문서가 기준입니다. 따로 준비할 것은 없습니다.

### 본문과 규칙

#### Current Contents

##### Paths

| Path                                            | Purpose                                                   |
| :---------------------------------------------- | :-------------------------------------------------------- |
| [00.workspace/](./00.workspace/README.md)       | 사람·에이전트 공통 업무 기준(SDLC, 승인, Git, 문서, 품질) |
| [01.requirements/](./01.requirements/README.md) | 사이트의 지속적인 요구사항                                |
| [02.architecture/](./02.architecture/README.md) | 진행 중인 개발의 구조와 설계 결정                         |
| [03.specs/](./03.specs/README.md)               | 변경 명세, 계획, 작업 증거                                |
| [05.operations/](./05.operations/README.md)     | 사람이 사용하는 운영 안내, 정책, 실행 절차, 사고 기록     |
| [90.references/](./90.references/README.md)     | 연구, 감사, 조회 자료                                     |
| [99.templates/](./99.templates/README.md)       | 형식 레지스트리와 템플릿                                  |

Language and Reader Navigation:

README의 사람용 안내는 한국어로 제공합니다. 명령, 경로, 식별자, 상태와 등록된 구조 제목은 유지합니다.
문서 언어의 규칙은 [문서 정책](00.workspace/README.md)이 소유합니다.

##### Owners

Document Ownership Classification:

이 README는 탐색 라우터입니다. 문서 소유권과 참조 경계는 [문서 정책](00.workspace/README.md),
생성, 완료, 종료는 [수명주기 정책](00.workspace/README.md)이 소유합니다.
종료된 문서의 원문은 Git 이력에만 있으며 이 저장소에는 보관 단계가 없습니다. AI 에이전트의 작업 안내는 [AGENTS.md](AGENTS.md)에 있습니다.

- [워크스페이스 기준](00.workspace/README.md)

## 적용과 확인

### 적용 방법

각 단계의 작업은 해당 단계의 `AGENTS.md`를 먼저 읽고 시작하며, 문서는 Registry 프로필의 현재 형식을 따릅니다.

- [공통 거버넌스](../.agents/README.md)
- [Stage 99](./99.templates/README.md)

### 확인 기준

```bash
node scripts/validation/validate-document-profiles.mjs --check
node scripts/validation/validate-cross-links.mjs
node scripts/validation/audit-lifecycle-transitions.mjs --staged
```

## 관계와 출처

### 관련 문서

함께 읽을 문서는 위의 Owners와 적용 방법에서 연결합니다.

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
