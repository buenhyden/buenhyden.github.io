---
title: "운영 실행 절차 색인"
version: "2.3.0"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-23"
layer: "operations"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 운영 실행 절차 색인

## 문서 개요

### 목적과 독자

Pages 배포 확인, 정적 내보내기 검증, 복구처럼 반복하는 명령 순서를 담은 Runbook을 찾는 곳입니다.
독자는 운영 절차를 실행하는 사람과 `devops-engineer`, `doc-writer` 역할입니다.

### 책임과 적용 범위

이 경로의 문서와 직접 자식을 안내합니다. Git 작업 절차는 [WS-PRC-0006](../../00.workspace/03.process/0006-git-workflow.md),
검증 절차는 [WS-QUA-0001](../../00.workspace/04.quality/0001-validation.md)이 소유합니다.

## 내용 계약

### 입력과 전제

이 폴더의 현재 파일과 아래 Owners에 연결한 소유 문서가 기준입니다. 따로 준비할 것은 없습니다.

### 본문과 규칙

#### Current Contents

##### Paths

이 폴더에는 이 README와 `####-<slug>.md` 형식의 Runbook 문서만 둡니다. 번호는 원본 저장소에서 옮겨 올 때의 것을 그대로 씁니다.

Active Documents:

| Path                             | Purpose                                                           |
| :------------------------------- | :---------------------------------------------------------------- |
| [0003-deploy.md](0003-deploy.md) | `RUN-0003` — active — 승인된 Pages 인계와 자급자족 정적 배포 검증 |

Retired Documents:

| Artifact ID | Disposition          | Current Owner                          | Notes                                                                            |
| :---------- | :------------------- | :------------------------------------- | :------------------------------------------------------------------------------- |
| RUN-0023    | retired (2026-12-18) | `hy-business.web` (별도 비공개 저장소) | `api/` Cloudflare Worker 분리 이관으로 이 저장소에서 종료됨 (`git-history-only`) |

##### Owners

이 폴더의 문서는 `operation/runbook` 프로필의 Runbook이며 `RUN-####` ID를 가집니다. Runbook은 시작·중단 조건, 승인과 영향 범위,
입력, 기대 신호, 복구, 증거 인계를 소유합니다.

- [템플릿](../../99.templates/README.md)
- [실행 절차 템플릿](../../99.templates/02.templates/05.operations/runbook.template.md)

## 적용과 확인

### 적용 방법

형식, 필수 heading, 경로, ID, 상태는 [레지스트리](../../99.templates/registry.json)에서 확인합니다.
존재하는 명령, workflow, 스크립트만 적고 루트 `package.json`과 `.github/workflows/`에서 먼저 확인합니다.
Runbook의 명령은 실행 승인이 아닙니다.

- [운영 루트](../README.md)
- [운영 안내](../01.guides/README.md)
- [운영 정책](../02.policies/README.md)

### 확인 기준

`operation/runbook` 프로필은 `draft`에서 `in-review`를 거쳐 `active`가 되고 `deprecated`, `superseded`, `retired`로 끝납니다.
발급한 ID는 다시 쓰지 않으며 처분된 문서는 ID와 현행 소유자로 인용하고 링크하지 않습니다.

## 관계와 출처

### 관련 문서

함께 읽을 문서는 위의 Owners와 적용 방법에서 연결합니다.

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
