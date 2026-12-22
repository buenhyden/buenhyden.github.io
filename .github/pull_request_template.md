# Pull Request

## Summary (개요)

<!-- 이 변경의 목적, 배경, 의도된 동작을 2~3줄로 요약합니다. PR 제목은 Conventional Commits (75자 이하)를 준수합니다. -->

## Kind & Target Branch (종류 및 대상 브랜치)

- [ ] 통합 개발 (`feature/*` → `dev`): Fast Integration Tier 대상
- [ ] 배포 승격 (`dev` → `main`): Release / Promotion Tier 대상
- [ ] 긴급 수정 (`hotfix/*` → `main`, 병합 후 `dev` 역병합 필수)
- [ ] 게시(publication): `publication/*` → `main` (`content/**`, `public/images/content/**`, `config/taxonomy/**`만 변경, 병합 후 `dev` 동기화 필수)
- [ ] CI/CD·배포·거버넌스

## Risk Tier (리스크 등급)

<!-- 기준: docs/05.operations/01.guides/0003-code-review-and-pr-guide.md -->

- [ ] **Low** — 일반 문서·가이드·단순 카피/오타 수정 (자동 게이트 + 간략 자가 점검)
- [ ] **Medium** — 앱 UI/로직, 테스트, 콘텐츠/스키마 변경 (자동 게이트 + 의미적 체크리스트 자가 점검 + 읽기 전용 에이전트 리뷰 1회)
- [ ] **High** — `.github/**`, `.husky/**`, `.npmrc`, `src/lib/{content-loader,safe-json-ld,seo}.ts`, `docs/00.workspace/**`, `.agents/**`, `.claude/**`, `.codex/**`, `next.config.ts`, `package*.json`, `hotfix/*`, `publication/*` (자동 게이트 + 4-도메인 정밀 리뷰 + 운영자 최종 diff·기준·반례 직접 검토)

## Semantic Self-Review Checklist (의미적 리뷰 체크리스트)

<!-- 포맷팅(Prettier), 린트(ESLint), 타입(tsc), 커밋/PR 제목 규칙, 경계 검사는 Hook/CI가 자동 수행합니다. 사람은 아래 의미적 항목에 집중합니다. -->

- [ ] **설계·경계**: 하나의 명확한 목적에 집중하며(권장 비생성 diff 500줄 이내), 기존 아키텍처·정적 Export(`output: 'export'`)·디자인 토큰 경계를 훼손하지 않습니다.
- [ ] **로직·엣지케이스**: 경계 조건, 누락 데이터, 양언어(`ko`/`en`) 분리 및 실패 경로가 안전하게 처리됩니다.
- [ ] **보안·공개 경계**: XSS/HTML sanitization, JSON-LD 이스케이프, 외부 URL 프로토콜 허용목록, 비공개 경로·비밀값 미노출 원칙을 지킵니다.
- [ ] **성능·접근성**: 불필요한 클라이언트 번들·CLS·하이드레이션 오류·WCAG AA 대비/키보드 회귀가 없습니다.
- [ ] **문서·테스트 정합성**: 동작·계약 변경 시 관련 테스트와 거버넌스/운영 문서를 함께 갱신했습니다.

## Publication checklist (게시 PR일 때)

- [ ] 원문과 번역본 두 게시본을 모두 읽었습니다.
- [ ] 초안(`draft: true`), 비공개 경로, 개인 주소, 비밀값이 없습니다.
- [ ] `Commitlint & Public Boundary`, `Content, Structure & Corpus Contracts`, `Release Static Export & Browser E2E`가 통과했습니다.

## Changes (변경사항)

-

## Risk Notes (리스크)

<!-- 부작용, 호환성 깨짐, 롤백 고려사항. High 리스크 변경은 수동 검토 근거를 적습니다. 없으면 "None". -->

## Verification (검증)

<!-- 실행한 명령과 결과. 실행하지 않은 검사도 적습니다. -->
