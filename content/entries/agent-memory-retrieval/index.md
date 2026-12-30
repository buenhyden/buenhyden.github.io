---
type: content/entry
status: active
locale: ko
slug: agent-memory-retrieval
title: AI 에이전트가 과거 기억을 조회하고 재검증하는 순서
description: 유한한 컨텍스트에서 필요한 기억만 찾고 현재 원본과 대조하는 조회 절차.
date: "2026-10-13"
updated: "2026-12-30"
draft: false
topic: tech
profile: tech-spec
numberCode: TECH-02
featuredOnHome: false
cover: /images/content/agent-memory-retrieval/cover.webp
content_kind: tutorial
content_subkind: how-to
techDomain: ai-agent
series: ai-agent-engineering
seriesPart: 2
categories:
  - ai-ml
tags:
  - ai-agent
  - memory
  - retrieval
  - context-window
relatedSkills:
  - ai
  - backend-and-database
relatedProjects:
  - hy-home-learned
relatedExperiences:
  - continuous-learning-and-writing
toc: true
comments: true
url: /entries/agent-memory-retrieval/
---

# AI 에이전트가 과거 기억을 조회하고 재검증하는 순서

에이전트가 이전 대화나 작업 기록을 모두 입력에 싣기 시작하면 토큰 예산을 쓰는 동안 지금 필요한 근거가 묻힐 수 있다. 필요한 기억을 찾되, 찾은 문장을 그대로 현재의 사실로 채택하지 않으려면 조회와 검증을 별도 단계로 다뤄야 한다.

## Problem

새 세션에서 “지난번 결정대로 이어서 작업해”라는 요청을 받았다고 하자. 지난 요약은 관련 결정을 찾는 출발점이다. 하지만 그 뒤 원본 문서와 코드가 바뀌었을 수 있다. 검색 결과가 관련성이 높다는 사실은 현재성·정확성·접근 권한의 증거가 아니다.

## Procedure

1. **조회 범위를 정한다.** 현재 사용자와 작업 범위에 속한 기록만 후보로 둔다. 후보에는 작성 시점, 출처, 대상 작업을 식별할 수 있는 정보를 유지한다. 다른 사용자의 기록이 검색 결과에 섞이지 않도록 애플리케이션의 인가를 조회 전에 적용한다.
2. **짧은 후보를 찾는다.** 작업 이름·경로·결정처럼 정확히 일치해야 할 단서는 키워드나 메타데이터로 찾는다. 표현이 달라도 의미가 같은 자료가 필요하면 의미 검색을 추가한다. 벡터 저장소는 선택지이며 모든 기억에 필요한 기본 구성은 아니다.
3. **원본과 대조한다.** 후보가 “현재 파일은 A”라고 말하면 현재 파일을 읽고, “테스트가 통과했다”라고 말하면 이번 변경에 맞는 검증 결과를 확인한다. 원본이 없거나 달라졌으면 기억의 상태를 미확인 또는 오래된 것으로 표시한다.
4. **컨텍스트에 넣을 양을 제한한다.** 확인한 핵심 주장, 출처, 남은 불확실성만 현재 질문에 맞춰 넣고 답변용 토큰도 남긴다. 요약이 필요한 경우 삭제한 맥락을 원본으로 다시 찾을 수 있어야 한다.

[LangGraph 메모리 문서](https://docs.langchain.com/oss/python/concepts/memory)는 스레드에 묶인 단기 상태와 스레드를 넘는 장기 store를 구분한다. [store 문서](https://docs.langchain.com/oss/python/langgraph/stores)의 namespace·검색 API는 구현 예이며 애플리케이션의 인가 정책을 대신하지 않는다. 실제 조회 순서와 보관 기간은 사용하는 시스템의 계약에 맞춰 정해야 한다.

## Verification

작은 평가셋에 현재 기록, 오래된 요약, 잘못된 사용자 범위의 기록, 검색에서 빠진 필수 근거를 함께 넣는다. 조회 결과가 없을 때 근거를 꾸며 내지 않는지, 오래된 후보를 원본과 충돌한다고 표시하는지, 접근할 수 없는 기록을 답변에 사용하지 않는지 확인한다. 긴 문서의 앞·중간·끝에 근거가 있는 경우도 비교할 만하다. [Lost in the Middle](https://arxiv.org/abs/2307.03172)는 평가한 장문 과제에서 위치 효과를 보고했으므로, 이 효과를 현재 모델의 보편 법칙으로 가정하지 말고 과제별로 측정한다.

이 검증 절차는 제안이며 실행 결과는 `NOT_RUN`이다. 검색 품질, 접근 제어, 응답 정확도와 토큰·지연 비용을 이 글에서 측정하지 않았다.

## Troubleshooting

- 관련 기록이 빠진다면 후보 생성과 검색 기준부터 확인한다. 컨텍스트 창만 늘리면 조회 누락은 해결되지 않는다.
- 서로 모순된 기록이 나온다면 최신 한 건을 자동 채택하지 말고 주체·작성 시점·원본의 현재 상태를 대조한다.
- 응답이 길고 느려진다면 실제 입력·출력 토큰과 사용량을 확인하고, 현재 질문과 관계없는 후보부터 줄인다. 모델별 한도는 사용하는 공급자의 현행 계약을 확인한다.

## References

- [LangChain Memory overview](https://docs.langchain.com/oss/python/concepts/memory) — 스레드 상태와 장기 기억의 범위.
- [LangGraph Stores](https://docs.langchain.com/oss/python/langgraph/stores) — namespace와 조회 API의 동작.
- [Liu et al., Lost in the Middle](https://arxiv.org/abs/2307.03172) — 평가된 장문 과제의 정보 위치 효과.
- [Sumers et al., Cognitive Architectures for Language Agents](https://arxiv.org/abs/2309.02427) — 기억·행동 모듈의 설계 관점.
