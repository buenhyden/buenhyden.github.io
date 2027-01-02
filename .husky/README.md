---
title: "로컬 Git 훅 진입점"
version: "1.0.0"
type: "common/readme"
status: "active"
owner: "devops-implementer"
updated: "2027-01-03"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request to standardize root directory READMEs (2027-01-03)"
---

# 로컬 Git 훅 진입점

## 문서 개요

### 목적과 독자

커밋 및 푸시 시점에 실행되는 Husky 로컬 Git 훅(`pre-commit`, `commit-msg`, `pre-push`)을 안내합니다. 유지보수자, `devops-implementer`, `security-analyst`를 독자로 합니다.

### 책임과 적용 범위

로컬 커밋 메시지 규칙(Conventional Commits), 포맷·린트·경계 선행 검사 및 호스트 전역 Git 훅 연계를 소유합니다. 원격 CI 게이트 정의는 [`.github/`](../.github/README.md)이 소유합니다.

## 내용 계약

### 입력과 전제

루트 `package.json`의 `prepare` 스크립트(`scripts/ops/install-husky.mjs`)와 `commitlint.config.ts`가 기준입니다.

### 본문과 규칙

#### Structure

| 직계 항목                              | 찾을 내용                                          |
| :------------------------------------- | :------------------------------------------------- |
| [commit-msg](./commit-msg)             | `commitlint`를 통한 Conventional Commits 형식 검증 |
| [pre-commit](./pre-commit)             | 커밋 직전 경량 경계·포맷·전역 Git 훅 검증          |
| [pre-merge-commit](./pre-merge-commit) | 로컬 병합 커밋 직전 보호 브랜치 및 경계 안전 검사  |
| [pre-push](./pre-push)                 | 원격 푸시 직전 보호 브랜치·정적 검사 실행          |

## 적용과 확인

### 적용 방법

의존성 설치(`npm ci` 또는 `npm run prepare`) 시 자동으로 연결되며, 훅 우회(`--no-verify`)는 금지합니다.

### 확인 기준

```bash
npm run verify:fast
```

## 관계와 출처

### 관련 문서

- [저장소 진입점](../README.md)
- [Git 정책](../docs/00.workspace/03.process/0004-git.md)
- [품질 정책](../docs/00.workspace/04.quality/0002-quality.md)

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
