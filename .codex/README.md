---
title: "Codex 런타임 어댑터"
version: "1.2.5"
type: "common/service-readme"
status: "active"
owner: "agent-runtime-engineer"
updated: "2026-12-14"
---

# .codex

## Service

### Purpose

Codex 네이티브 설정과 Hook 전송이 [공통 라우터](../.agents/README.md)에 연결되는
진입점입니다. 로딩과 신뢰 조건은 [provider.md](provider.md)가 소유합니다.

이 폴더의 소유자는 frontmatter의 `owner`인 `agent-runtime-engineer`입니다.

### Interfaces

공유 원본과 생성 순서, 네이티브 신뢰·승인의 제한은 [공급자 계약](provider.md)에서
확인합니다. `CODEX_PROJECT_DIR`은 전송기가 자신의 위치에서 얻은 물리 루트와의
일치 주장일 뿐 권한 원본이 아닙니다. Codex는 공유 코어로 자기 이벤트를 전달하며
Claude 어댑터를 실행하지 않습니다. 전역 설정·자격증명·개인 런타임 상태는 범위 밖입니다.

| 직계 항목                          | 찾을 내용                                    |
| :--------------------------------- | :------------------------------------------- |
| [agents/](./agents/README.md)      | 생성된 TOML 역할 정의                        |
| [config.toml](config.toml)         | 승인·샌드박스 기본값과 기억 끄기             |
| [hooks/](./hooks/README.md)        | Hook 전송 안내                               |
| [hooks.json](hooks.json)           | 이벤트·기능 등록                             |
| [hook-runner.sh](hook-runner.sh)   | 공유 실행 코어로 전달하는 전송기             |
| [hook-runner.mjs](hook-runner.mjs) | Windows용 Node 전송기                        |
| [provider.md](provider.md)         | Codex 로딩·발견·신뢰 조건                    |
| [rules/](./rules/)                 | 금지 명령 규칙(rm -rf·force push·hard reset) |

Skill은 실제 [공통 루트](../.agents/skills/README.md)에서 발견합니다.
중복 `.codex/skills` 보기와 대칭만을 위한 설정은 만들지 않습니다.

## Usage

### Prerequisites

Codex가 신뢰된 프로젝트에서 읽는 네이티브 설정입니다. `config.toml`은 요청 시 승인,
작업공간 쓰기와 네트워크 차단을 정합니다. Windows의 `commandWindows`는 Node에서
Git 환경을 정리하고 실제 루트를 구해 `hook-runner.mjs`를 실행합니다. POSIX의 `hook-runner.sh`는
bash·GNU `timeout`·Node를 사용합니다. 두 전송기는 같은 공유 코어와 출력 검증기를
사용합니다. Node.js 26 기준은 [환경 헌장](../docs/00.workspace/05.environment/0002-environment-charter.md)이
소유하고 `scripts/validation/validate-runtime.mjs`가 패키지·CI와의 일치를 검사합니다.

샌드박스는 `.git`, `.agents`, `.codex`를 읽기 전용으로 두고 네트워크를 끄며, 커밋·병합·푸시와 작업공간 밖 명령은 운영자가 답하는 요청 시 승인으로 넘어갑니다(`config.toml`). `rules/project.rules`는 `rm -rf`, 강제 푸시, `git reset --hard`를 금지합니다. `[memories]`는 생성과 사용을 모두 끄며 작업공간 기억 저장소가 이를 대신합니다. 전역 설정·자격증명·개인 런타임 상태는 읽지 않습니다.

### Selected Start

공유 원본과 Role·Skill 본문은 `.agents/**`에서 고치고 이 폴더에서는 네이티브 투영과 전송 설정만 바꿉니다. 역할 매니페스트는 생성기의 `--provider codex`로 재생성합니다. Skill은 중복 `.codex/skills` 없이 공통 루트에서 발견합니다.

이 영역을 사용하거나 수정할 때 아래 Verification의 정규 진입점을 따릅니다.

## Checks

### Readiness

[품질 정책](../docs/00.workspace/04.quality/0002-quality.md)에 맞춰 가져오기와 공급자 집중 검증을
선택합니다. 생성기의 문서화된 `--provider`로 투영을 재생성하고 두 번째 출력의 고정점을
확인합니다. 네이티브 발견·호출·모델 가용성·신뢰된 Hook 실행은 각각 실제 관찰이 필요합니다.

```bash
node scripts/validation/validate-agent-imports.mjs
```

### Failure Handling

현재 이 폴더를 운영하는 Runbook입니다. 전체 색인은 [운영 실행 절차 색인](../docs/05.operations/03.runbooks/README.md)입니다.

- [WS-QUA-0001 검증 Runbook](../docs/05.operations/03.runbooks/README.md): 변경 표면에 맞는 검증 선택과 실행

문서 형식과 수명주기는 Stage 99와 현재 거버넌스 원본을 따릅니다.

정적 검사가 실패하면 변경을 멈추고 원본·생성물·설정의 불일치를 고칩니다. 두 번째 재생성 출력이 같은지 고정점을 확인하며, 네이티브 발견·호출·모델 가용성·신뢰된 Hook 실행은 각각 실제 관찰을 따로 기록합니다. 신뢰되지 않은 프로젝트에서는 `.codex` 설정과 규칙이 적용되지 않으므로 신뢰 조건은 [provider.md](provider.md)에서 확인합니다. 운영 소유자는 `agent-runtime-engineer`입니다.
