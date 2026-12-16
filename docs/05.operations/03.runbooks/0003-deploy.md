---
title: "배포 Runbook"
version: "1.10.0"
type: "operation/runbook"
status: "active"
owner: "devops-engineer"
updated: "2026-12-16"
artifact_id: "RUN-0003"
layer: "operations"
---

# 배포 Runbook

## Trigger and Scope

### Trigger

사용자가 공개 사이트의 배포나 배포 재시도를 명시적으로 요청했을 때 사용한다. `main`에 병합하면
배포가 자동으로 시작되므로, 병합 승인이 곧 배포 승인이다. 로컬 검증 성공은 원격 작업 승인이 아니다.

### Targets

이 저장소의 `.github/workflows/pages-build-deploy.yml`(Pages CI Build and Deploy)이 대상이다.
이 workflow는 `main` push나 `main`에서의 수동 실행으로 이 커밋만 빌드·배포하며 다른 저장소를 읽지 않는다.
원격 작업은 각각 별도 승인 범위이며, 로컬 검사만으로는 원격 배포 성공을 주장하지 않는다.

## Preflight

### Authority

- 병합, 수동 실행, 재시도, rollback 각각의 승인을 확인한다.
- 로컬 검사는 저장소 루트에서 [환경 정책](../../00.workspace/05.environment/0002-environment-charter.md)의
  Node 런타임으로 실행한다.

### Environment

- 입력은 `main`의 정확한 커밋이다. workflow는 그 커밋을 checkout하고 `git rev-parse HEAD`가
  실행 SHA와 같은지 확인한 뒤 빌드한다.
- 배포는 GitHub Actions Pages(`github-pages` Environment)로 한다. 빌드 작업은 `contents: read`만,
  배포 작업만 `pages: write`와 `id-token: write`를, smoke 작업은 쓰기 권한 없이 실행한다.
- 자격증명 값을 읽거나 공개하지 않는다. 배포 workflow는 secret을 읽지 않는다.

## Procedure

### Steps

| Step | Action                                                              | Expected Result                                   | On Failure                                   |
| ---- | ------------------------------------------------------------------- | ------------------------------------------------- | -------------------------------------------- |
| 1    | 배포 workflow 계약을 로컬에서 확인한다.                             | 계약 검사와 테스트가 통과한다.                    | Stop Conditions에 따라 병합하지 않는다.      |
| 2    | 같은 빌드 검사를 로컬에서 실행한다.                                 | build·manifest·provenance·export 검사가 통과한다. | 원인을 고친 뒤 다시 실행한다.                |
| 3    | 병합·수동 실행·재시도·rollback의 작업 승인을 각각 확인한다.         | 각 작업의 승인이 확인된다.                        | 승인이 없으면 해당 작업을 진행하지 않는다.   |
| 4    | `main`에 병합하거나 승인된 수동 실행을 한다.                        | build·deploy·smoke 세 작업이 성공한다.            | 실행 식별자와 오류 요약을 보존하고 중단한다. |
| 5    | 공개 사이트의 manifest와 HTML 서명이 그 커밋인지 확인하고 기록한다. | 실행 식별자와 배포 커밋·URL이 기록된다.           | Escalation에 따라 다음 소유자에게 넘긴다.    |

1. 배포 workflow 계약을 확인한다.

   ```bash
   node .github/scripts/validate-pages-workflow.mjs
   node --test .github/scripts/validate-pages-workflow.test.mjs
   ```

   기대 결과는 두 명령의 종료 코드 `0`이다.

2. 같은 빌드 검사를 로컬에서 실행한다. `npm run test:build-check`는 `build:ci`, `build:manifest`,
   `verify:provenance`와 이어지는 검사를 workflow와 같은 순서로 실행한다.
3. 병합, 수동 실행, 재시도와 rollback의 작업 승인을 각각 확인한다.
4. `main`에 병합하거나 승인된 수동 실행을 한다. workflow는 빌드 작업에서
   `npm run build:ci`, `build:manifest`, `verify:provenance`, `verify:html-signature`, `verify:export`를
   실행하고, 공개 artifact만 올린 뒤 배포하며, 배포 뒤 공개 사이트의 manifest와 HTML 서명을 확인한다.
5. 실행 식별자와 배포된 커밋, URL을 소유 Task 또는 실제 Incident에 기록한다.

### Stop Conditions

- 배포 workflow 계약 검사가 종료 코드 `0`이 아니면 병합하지 않는다.
- 작업 승인이 확인되지 않으면 병합·수동 실행·재시도를 하지 않는다.
- smoke 작업이 공개 manifest나 HTML 서명의 불일치를 보고하면 다음 배포를 멈추고 원인을 확인한다.

## Verification

### Expected Results

build·deploy·smoke 세 작업이 모두 성공해야 한다. 공개 manifest와 HTML 서명은 실행한 커밋의
40자리 SHA와 저장소·실행 식별자를 가리켜야 한다. 빌드 작업은 읽기 권한만, 배포 작업만 Pages
쓰기 권한을 가져야 한다. 로컬 검사만 수행했다면 원격 배포 성공으로 보고하지 않는다.

### Unverified Conditions

현재 export는 source SHA와 builder/run identity를 manifest 및 HTML에 기록하고,
소비 전 검증에서 기대 입력과 비교한다. source SHA는 움직이는 branch의 현재
값으로 대체하지 않는다. `tests/unit/lib/runtime/deployment-provenance.unit.test.ts`의
독립 `a` 40자리 / `b` 40자리 입력은 manifest source가 다를 때
`SOURCE_SHA_MISMATCH`를 요구하며, 정상 입력은 finding이 없어야 한다.
이 로컬 보장은 배포 성공, artifact의 서명된 attestation 또는 SLSA 인증이 아니다.

- 배포 artifact는 언제나 정확한 커밋에서 다시 빌드한다. 이전에 성공한 artifact를 이름이나
  workflow 성공 상태만으로 재사용하지 않는다.
- billing이나 지출 한도로 시작하지 못한 hosted job은 PASS가 아니다. 차단 결과를 보존하고
  계정 소유자가 외부 조건을 해결한 뒤 실제 hosted 실행 증거를 얻는다.

로컬 검증은 hosted 실행 증거를 대신하지 않는다.

## Escalation

### Next Owner

배포 실패나 불확실한 승인은 운영자와 `devops-engineer`에게 비밀 없는 실행 식별자와 오류 요약, 필요한 원격 복구 조건으로 전달한다.
토큰 회전, artifact 삭제, branch protection 변경과 교정 배포는 각각 별도 보호 작업이므로 추가 승인 없이 진행하지 않는다.

관련 문서:

- [에이전트 승인 정책](../../00.workspace/04.quality/0003-approval.md)
- [Git Runbook](../../00.workspace/03.process/0006-git-workflow.md)
- [검증 Runbook](../../00.workspace/04.quality/0001-validation.md)

### Recovery or Forward Repair

1. 승인이나 workflow 검증이 불확실하면 병합과 수동 실행을 멈춘다.
2. 실패 시 비밀 없는 실행 식별자와 오류 요약을 보존한다. 권한을 넓히거나
   움직이는 브랜치로 우회하지 않는다. 운영자와 `devops-engineer`에게 원격 복구 조건을 전달한다.
3. 배포를 되돌릴 때는 원인 커밋을 되돌리는 PR을 `main`에 병합해 다시 배포한다.
4. 토큰 회전, artifact 삭제, branch protection 변경과 교정 배포는 각각 별도 보호 작업이다.
