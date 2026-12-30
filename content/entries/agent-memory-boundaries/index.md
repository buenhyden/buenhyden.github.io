---
type: content/entry
status: active
locale: ko
slug: agent-memory-boundaries
title: AI 에이전트 메모리에서 과거 기록과 현재 사실을 구분하는 법
description: 긴 작업을 재개할 때 에이전트의 요약과 기록을 현재 근거·권한과 구분하는 설계 기준.
date: "2026-10-13"
updated: "2026-12-30"
draft: false
topic: tech
profile: tech-spec
numberCode: TECH-01
featuredOnHome: true
cover: /images/content/agent-memory-boundaries/cover.webp
content_kind: report
content_subkind: design-analysis
techDomain: ai-agent
series: ai-agent-engineering
seriesPart: 1
categories:
  - ai-ml
tags:
  - ai-agent
  - memory
  - context-window
  - verification
relatedSkills:
  - ai
  - backend-and-database
relatedProjects:
  - hy-home-learned
relatedExperiences:
  - continuous-learning-and-writing
toc: true
comments: true
url: /entries/agent-memory-boundaries/
---

# AI 에이전트 메모리에서 과거 기록과 현재 사실을 구분하는 법

긴 작업을 다시 시작한 에이전트가 이전 실행의 요약에서 “검증 완료”를 읽었다고 하자. 그 기록은 당시 무슨 일이 있었는지를 알려주지만, 지금 파일이 같은지 또는 같은 검증이 통과하는지는 알려주지 않는다. 재개 시점의 질문은 **무엇을 기억할지보다 어떤 기억을 현재 판단에 사용할 수 있는지**다.

## Context

모델의 컨텍스트 창은 유한하다. 모든 과거 대화와 자료를 매번 넣기 어렵기 때문에 요약하거나 외부에 기록하고 필요할 때 가져온다. 긴 입력을 모두 담더라도 특정 과제에서는 관련 정보의 위치에 따라 성능이 달라질 수 있다. 따라서 더 큰 창 자체가 기록의 정확성이나 현재성을 보장하지 않는다. [Lost in the Middle](https://arxiv.org/abs/2307.03172)의 결과는 평가한 장문 질문 응답·검색 과제에 한정된다.

[CoALA](https://arxiv.org/abs/2309.02427)는 에이전트 기억을 모듈로 바라보는 틀을 제시한다. 설계에서는 정보가 맡는 역할을 구분하면 된다. 작업 기억은 현재 요청과 진행 상태, 에피소드 기억은 이전 실행과 결정을, 의미 기억은 재사용할 사실을, 절차 기억은 반복할 지침을 다룬다. 네 역할에 각각 다른 데이터베이스가 필요한 것은 아니다.

## Design

작업을 재개할 때는 기록의 문장보다 그 **범위와 확인 가능한 원본**을 먼저 본다.

1. 이전 요약에서 관련 파일, 결정, 실패 지점을 찾는다. “검증 완료” 같은 문구는 당시의 에피소드로 취급한다.
2. 현재 파일과 적용되는 지침, 실행 결과를 다시 확인한다. 기록과 현재 원본이 다르면 현재 원본을 기준으로 판단하고 차이를 드러낸다.
3. 반복 사용 가능한 원칙만 장기 지식으로 남긴다. 특정 실행의 성공 여부와 일시적인 권한은 일반 규칙으로 승격하지 않는다.

예를 들어 과거 기록이 “테스트 통과”라고 해도 의존 코드가 바뀌었다면 해당 결과를 현재 변경의 증거로 쓸 수 없다. 반대로 기록에 실패한 테스트와 관련 경로가 남아 있다면, 그 정보는 재검증할 위치를 좁히는 데 유용하다.

대화의 스레드 상태와 세션을 넘어 보존하는 정보도 분리해야 한다. [LangGraph 메모리 설명](https://docs.langchain.com/oss/python/concepts/memory)의 checkpointer와 store는 그 프레임워크에서 두 범위를 구현하는 예다. 저장 위치나 namespace만으로 애플리케이션의 사용자 인가가 성립하지 않으므로, 기록을 읽기 전에 현재 요청의 주체와 접근 범위를 확인해야 한다.

## Alternatives

전체 대화를 계속 넣으면 원문을 함께 볼 수 있지만 토큰·지연 비용과 관련 없는 맥락이 늘어난다. 요약만 남기면 짧아지지만 빠진 사실을 복구하기 어렵다. 벡터 검색은 후보를 찾는 데 도움이 될 수 있으나 유사도는 출처의 최신성이나 읽기 권한을 판정하지 않는다. 기록의 규모와 요구 사항에 맞춰 파일, 검색 색인, 데이터베이스 중 필요한 수단만 택한다.

## Evaluation

이 경계가 작동하는지 확인하려면 서로 다른 사용자 기록이 섞이지 않는지, 오래된 요약과 현재 파일이 충돌할 때 현재 근거가 우선하는지, 출처 없는 기억을 불확실한 것으로 표시하는지 살핀다. 재개 전후에 같은 결론을 내는지만으로는 충분하지 않다. **어떤 현재 근거로 결론을 냈는지**를 추적할 수 있어야 한다.

이 글의 평가 절차는 제안이며 실행 결과는 `NOT_RUN`이다. 기억의 재사용 정확도, 사용자 간 격리, 비용과 지연의 개선을 측정하지 않았다.

## References

- [Sumers et al., Cognitive Architectures for Language Agents](https://arxiv.org/abs/2309.02427) — 모듈식 기억 관점.
- [Liu et al., Lost in the Middle](https://arxiv.org/abs/2307.03172) — 평가된 장문 과제에서 정보 위치에 따른 성능 차이.
- [LangChain Memory overview](https://docs.langchain.com/oss/python/concepts/memory) — 프레임워크의 스레드 상태와 장기 store 구분.
