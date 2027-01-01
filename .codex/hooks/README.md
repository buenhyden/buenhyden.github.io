---
title: "Codex Hook 전송"
version: "1.4.0"
type: "common/service-readme"
status: "active"
owner: "agent-runtime-engineer"
updated: "2027-01-01"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# Codex Hook 전송

## 문서 개요

### 목적과 독자

Codex Hook 전송의 안내 폴더입니다. 실행 스크립트와 이벤트 설정은 부모 폴더에 있으며
이 폴더가 별도로 보유하지 않습니다.

이 폴더의 소유자는 frontmatter의 `owner`인 `agent-runtime-engineer`입니다.

### 책임과 적용 범위

이 폴더의 직접 자식과 쓰는 법을 안내합니다. 규칙과 승인은 연결한 정책이 소유합니다.

## 내용 계약

### 입력과 전제

Windows는 `commandWindows`에서 `node .codex/hook-runner.mjs <Event> <capability>`로
부모 폴더의 `hook-runner.mjs`를 직접 실행합니다. 인라인 data URL 없이 외부 실행 파일만
호출하며, `hook-runner.mjs`가 `scripts/lib/git/git-env.mjs`로 Git 환경을 정리하고 실제
Git 루트를 확인한 뒤 공유 코어를 실행합니다. POSIX는 `hook-runner.sh`와 bash·GNU `timeout`·Node를
사용합니다. Node.js 기준은
[환경 헌장](../../docs/00.workspace/05.environment/0002-environment-charter.md)이 소유합니다.

전송기는 자신의 위치로 물리 Git 루트를 구하고 `CODEX_PROJECT_DIR`이 있으면 그 경로가 같은 루트인지 확인하며, 다르면 `CODEX_PROJECT_DIR_MISMATCH`로 종료합니다. 중첩 호출은 `CODEX_HOOK_REENTRY`로 거부하고 공유 코어 외의 정책이나 처분을 결정하지 않습니다. 이 폴더는 실행 파일을 보유하지 않습니다.

### 본문과 규칙

#### Service

##### Interfaces

네이티브 전송과 루트·신뢰 조건은 [공급자 계약](../provider.md), 공통 행동은
[하네스 정책](../../.agents/governance/harness.md)이 소유합니다. 어댑터는 정책이나
처분을 결정하지 않습니다.

#### Failure Handling

현재 이 폴더를 운영하는 Runbook입니다. 전체 색인은 [운영 실행 절차 색인](../../docs/05.operations/03.runbooks/README.md)입니다.

- [WS-QUA-0001 검증 Runbook](../../docs/00.workspace/04.quality/0001-validation.md): 변경 표면에 맞는 검증 선택과 실행

문서 형식과 수명주기는 Stage 99와 현재 거버넌스 원본을 따릅니다.

두 전송기는 실패한 코어의 부분 stdout을 폐기하고 성공 출력도 같은 닫힌 계약으로
검사합니다. 코어 제한은 10초이고 네이티브 Hook 제한은 15초입니다.
권한 거절 메시지는 비밀값이 없는 오류 코드로 실패 위치를 구별합니다.
실패한 `PreToolUse`는 종료 코드 2, `PermissionRequest`는 구조화된 거절과 종료 코드 0을
반환합니다. 다른 이벤트의 실패는 비영 종료입니다. 네이티브 호출·신뢰·실제 거절은
정적 검사와 별도로 관찰합니다. 운영 소유자는 `agent-runtime-engineer`입니다.

## 적용과 확인

### 적용 방법

Adapter Map:

- [hooks.json](../hooks.json): Codex 이벤트·기능 등록
- [hook-runner.sh](../hook-runner.sh): POSIX 전송기
- [hook-runner.mjs](../hook-runner.mjs): Windows Node 전송기
- [공유 실행 코어](../../scripts/ops/agent-hook-runtime.mjs): 공급자 중립 진입점
- [Hook 레지스트리](../../.agents/governance/hook-capability-registry.json): 기능과 채택 구성원
- [provider.md](../provider.md): 공급자별 로딩·신뢰 조건

Trusted-Root and Transport Checklist:

루트 검증과 전달 순서는 [provider.md](../provider.md)와 전송기에서 확인합니다.
전송기는 자신의 위치로 물리 Git 루트를 구하고 `CODEX_PROJECT_DIR`이 있으면
일치를 확인한 뒤 공유 코어만 호출합니다. 전달 인자는
`--provider codex --event EVENT --capability CAPABILITY --workspace-root VERIFIED_ROOT`입니다.
이벤트 변경의 원본·설정·검증 일치는 가져오기 검증으로 확인합니다.

Capability Bindings:

이벤트·매처·기능명·차단 권한은
[Hook 레지스트리](../../.agents/governance/hook-capability-registry.json)가 소유합니다.
`allow`와 검증 경계는 [품질 정책](../../docs/00.workspace/04.quality/0002-quality.md)에서 확인합니다.

### 확인 기준

```bash
node scripts/validation/validate-agent-imports.mjs
node scripts/validation/validate-cross-links.mjs
```

## 관계와 출처

### 관련 문서

함께 읽을 문서는 위의 Interfaces와 적용 방법에서 연결합니다.

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
