---
title: "GitHub 워크플로 및 자동화 구성"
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

# GitHub 워크플로 및 자동화 구성

## 문서 개요

### 목적과 독자

GitHub Actions 기반 계층화 CI, 야간 보안·회귀 배치, 정적 내보내기 GitHub Pages 배포, Release Please 자동화 및 워크플로 계약 검증 스크립트의 진입점입니다. 운영자, `devops-implementer`, `devops-engineer`, `security-analyst`를 독자로 합니다.

### 책임과 적용 범위

저장소의 CI/CD 워크플로(`.github/workflows/`), Dependabot·라벨러 설정, 배포 계약 검증기(`.github/scripts/`)를 소유합니다. 모든 워크플로는 GitHub 호스트 러너(`ubuntu-latest`)에서 저장소 시크릿 없이 실행되며, 모든 외부 액션은 40자리 커밋 SHA에 고정합니다.

## 내용 계약

### 입력과 전제

이 폴더의 설정과 `.nvmrc`, 루트 `package.json`, [실행 환경 정책](../docs/00.workspace/05.environment/0002-environment-charter.md)이 기준입니다.

### 본문과 규칙

#### Structure

| 직계 항목                                              | 찾을 내용                                                |
| :----------------------------------------------------- | :------------------------------------------------------- |
| [ISSUE_TEMPLATE/](./ISSUE_TEMPLATE/)                   | 버그·개선 이슈 작성 템플릿                               |
| [scripts/](./scripts/)                                 | Pages 배포 워크플로 정책 계약 검증 스크립트              |
| [workflows/](./workflows/)                             | 계층화 CI, 야간 보안·회귀 배치, Pages 배포, Release 구성 |
| [CODEOWNERS](./CODEOWNERS)                             | 보호 경로별 필수 검토 소유자 지정                        |
| [dependabot.yml](./dependabot.yml)                     | npm·GitHub Actions 자동 의존성 업데이트 및 쿨다운 설정   |
| [labeler.yml](./labeler.yml)                           | PR 경로 기반 자동 라벨링 규칙                            |
| [pull_request_template.md](./pull_request_template.md) | 표준 PR 체크리스트 및 검증 증거 템플릿                   |
| [SECURITY.md](./SECURITY.md)                           | 취약점 신고 절차 및 보안 대응 정책                       |

## 적용과 확인

### 적용 방법

워크플로 변경 전 [Git 정책](../docs/00.workspace/03.process/0004-git.md)과 [품질 정책](../docs/00.workspace/04.quality/0002-quality.md)을 확인하고, 변경 후 워크플로 계약 테스트와 보안 스캐너로 검증합니다.

### 확인 기준

```bash
npm run test:workflows
node scripts/audit/run-security-scanners.mjs --mode pr
```

## 관계와 출처

### 관련 문서

- [저장소 진입점](../README.md)
- [Git 정책](../docs/00.workspace/03.process/0004-git.md)
- [실행 환경 정책](../docs/00.workspace/05.environment/0002-environment-charter.md)

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
