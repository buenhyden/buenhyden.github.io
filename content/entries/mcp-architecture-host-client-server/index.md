---
type: content/entry
status: active
locale: ko
slug: mcp-architecture-host-client-server
title: MCP 구조로 보는 도구 연결의 책임 분담
description: 모델 도구 사용 사례에서 MCP를 호스트, 클라이언트, 서버와 두 계층으로 나눠 각 쪽이 맡는 책임을 정리합니다.
date: "2026-10-21"
updated: "2026-12-30"
draft: false
topic: tech
profile: tech-spec
numberCode: TECH-04
featuredOnHome: true
cover: /images/content/mcp-architecture-host-client-server/cover.webp
content_kind: report
content_subkind: architecture-analysis
techDomain: mcp
series: ai-agent-engineering
seriesPart: 4
categories:
  - ai-ml
tags:
  - mcp
  - llm
  - ai-agent
  - protocol
  - api
relatedSkills:
  - ai
  - backend-and-database
  - infra-and-platform
relatedProjects:
  - hy-home-learned
  - hy-home-docker
relatedExperiences:
  - continuous-learning-and-writing
toc: true
comments: true
url: /entries/mcp-architecture-host-client-server/
---

# MCP 구조로 보는 도구 연결의 책임 분담

사내 문서 검색 도구를 코드 편집기와 채팅 앱에서 함께 쓰고 싶다고 합시다. 앱마다 연결 코드를 따로 만들면 같은 도구를 두 번 유지해야 합니다. MCP(Model Context Protocol)는 이 연결을 하나의 규약으로 묶습니다. 이 글은 MCP를 쓸 때 **누가 무엇을 책임지는지**를 구조 순서대로 정리합니다. 설명은 2026-07-28 개정판을 기준으로 합니다.

## 출발점: 함수 호출

이 글의 모델 도구 사용 사례에서는 MCP를 모델 API의 함수 호출과 연결해 설명합니다. 함수 호출에서 모델은 함수를 직접 실행하지 않습니다. 애플리케이션이 도구 정의 목록을 보내면 모델은 호출할 도구와 인자를 구조화된 형태로 요청하고, 실행과 결과 전달은 애플리케이션이 맡습니다. [Claude API](https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview)에서는 이 요청이 `tool_use` 블록으로 오고 결과는 같은 호출 ID의 `tool_result` 블록으로 돌려줍니다. 필드 이름은 공급자마다 다릅니다.

모델은 코드가 아니라 도구 정의만 보고 판단합니다. 그래서 도구의 이름, 설명, 입력 스키마는 API 문서이면서 프롬프트 역할도 합니다. [Anthropic의 에이전트 설계 글](https://www.anthropic.com/engineering/building-effective-agents)은 도구를 사람용 인터페이스만큼 공들여 설계하라고 권합니다. 모델이 자주 틀리는 입력은 인자 설계를 바꿔 실수하기 어렵게 만듭니다(poka-yoke). 예를 들어 상대 경로 대신 절대 경로만 받게 합니다. 인자 이름과 설명도 사용법이 분명히 드러나도록 다듬습니다.

MCP는 이 도구 정의와 호출을 여러 애플리케이션이 공유하게 하는 연결 규약입니다. 모델 호출 방식이나 받은 맥락을 프롬프트에 넣는 방식은 정하지 않습니다.

## 세 참여자

[MCP 구조 개요](https://modelcontextprotocol.io/docs/2026-07-28/learn/architecture)는 참여자를 셋으로 나눕니다. 이 구분은 논리 역할이므로 작은 스크립트에서는 한 프로세스가 호스트와 클라이언트를 겸해도 됩니다.

| 역할       | 하는 일                                                       | 책임의 핵심                            |
| :--------- | :------------------------------------------------------------ | :------------------------------------- |
| 호스트     | 사용자와 모델을 소유하고 서버 연결을 조정하는 AI 애플리케이션 | 도구 목록 통합, 사용자 동의, 권한 판단 |
| 클라이언트 | 호스트 안에서 서버 하나와의 연결을 맡는 구성 요소             | 기능 발견, 호출 전달, 결과 검증        |
| 서버       | 도구, 리소스, 프롬프트를 내놓는 프로그램                      | 도구 계약 설계, 입력 검증, 접근 제어   |

클라이언트와 서버는 일대일로 짝을 이룹니다. 서버 세 개를 쓰는 호스트는 클라이언트 세 개를 만듭니다. 여러 서버를 모으는 프록시를 만들면 그 프록시가 다시 서버 역할을 합니다.

### 호스트: 마지막 판단 지점

서버는 도구 설명과 결과를 만들지만, 사용자 화면과 모델 호출은 호스트가 쥐고 있습니다. 그래서 권한 판단의 마지막 지점은 호스트입니다. [Tools 명세](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)는 신뢰된 서버가 아니면 도구 주석(annotation)을 믿지 말라고 요구합니다. 도구 주석이 읽기 전용이라고 표시해도 호스트가 그대로 믿으면 안 된다는 뜻입니다.

여러 서버의 도구를 하나의 목록으로 합치는 일도 호스트의 몫입니다. 서버마다 같은 이름의 도구가 있을 수 있으므로 이름 충돌을 해소하는 규칙이 필요합니다. 처음부터 불러온 도구 정의는 요청마다 입력 토큰을 차지하므로, 연결한 서버가 많으면 필요할 때만 정의를 불러오는 방식도 검토합니다([progressive tool discovery](https://modelcontextprotocol.io/docs/2026-07-28/develop/clients/client-best-practices#progressive-tool-discovery)).

### 클라이언트: 연결과 오류 처리

클라이언트는 서버가 지원하는 개정판과 기능을 확인하고, `tools/list`로 받은 목록을 모델 API의 도구 정의 형식으로 바꿉니다. 모델이 도구 호출을 반환하면 `tools/call`로 서버에 전달합니다.

명세는 오류를 두 종류로 나눕니다. 모르는 도구, 형식이 잘못된 요청, 서버 오류 같은 프로토콜 오류는 모델이 고치기 어려우므로 대개 코드나 설정을 고쳐야 합니다. 도구 실행 중 생긴 실행 오류(`isError: true`)는 모델에 보여 주면 모델이 인자를 고쳐 다시 시도할 수 있습니다. 명세는 클라이언트가 결과를 모델에 넣기 전에 검증하고, 호출 시간 제한과 감사 기록을 두도록 권고합니다.

### 서버: 모델이 오해하지 않을 계약

서버는 지원하는 기본 요소를 기능(capability)으로 선언합니다. 도구(tools)는 모델이 실행을 요청하는 함수이고, 리소스는 맥락으로 읽어 들이는 데이터이며, 프롬프트는 사용자가 고르는 지시 양식입니다. 기존 시스템을 연결할 때는 무엇이 행동이고 무엇이 읽기 전용 맥락인지부터 나눕니다.

도구는 이름, 설명, 입력 JSON Schema(`inputSchema`)로 정의합니다. 구조화된 결과를 돌려줄 때는 출력 스키마(`outputSchema`)를 두고 그에 맞는 `structuredContent`를 반환합니다. 기존 REST API를 그대로 감싸기보다 모델이 수행할 작업 단위로 도구를 묶는 편이 좋습니다. 저수준 엔드포인트를 그대로 노출하면 모델이 여러 단계를 스스로 조합해야 하고, 순서를 틀릴 기회도 늘어납니다.

명세는 서버가 모든 도구 입력을 검증하고, 접근 제어와 호출 빈도 제한을 두고, 출력을 정제하도록 요구합니다. 실행 오류 메시지는 원인과 허용 범위를 함께 적어 모델이 고칠 수 있게 씁니다.

## 두 계층

### 데이터 계층: 메시지의 의미

데이터 계층은 [JSON-RPC 2.0](https://www.jsonrpc.org/specification)의 요청, 응답, 알림 위에 기능 발견, 기본 요소 호출, 변경 알림을 얹습니다. 어떤 전송을 쓰든 이 계층의 메시지는 같습니다.

2026-07-28 개정판은 연결 단위 세션과 `initialize` 핸드셰이크를 없앴습니다. 모든 요청이 `_meta`에 프로토콜 버전과 클라이언트 기능을 싣고, 서버는 각 요청만 보고 처리합니다. 클라이언트는 `server/discover`로 지원 버전과 기능을 한 번에 확인할 수 있습니다. 서버가 사용자 입력이 필요하면 `InputRequiredResult`를 돌려주고, 클라이언트가 답을 붙여 원래 요청을 다시 보냅니다. 장바구니처럼 호출 사이에 상태가 필요하면 도구가 핸들을 돌려주고 다음 호출이 그 핸들을 인자로 받습니다.

서버가 사용자에게 추가 정보를 묻는 기능을 엘리시테이션(elicitation)이라 하며, 이 요청도 `InputRequiredResult`로 전달됩니다. 이전 개정판의 샘플링(sampling)과 로깅은 2026-07-28에서 폐기 예정(deprecated)으로 바뀌었습니다.

무상태 설계는 서버를 수평 확장할 때 요청을 여러 인스턴스에 나누어 보내기 쉽게 합니다. 다만 서버가 핸들처럼 인스턴스별 상태를 들고 있거나 인증·외부 의존성이 인스턴스마다 다르면 라우팅과 공유 상태를 따로 설계해야 합니다. 다만 2025-11-25까지의 개정판은 핸드셰이크와 연결 세션을 썼으므로, 오래된 자료의 생명주기 설명을 현재 개정판에 그대로 적용하면 틀립니다.

### 전송 계층: 프로세스와 통신 경로

[전송 명세](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports)의 표준 전송은 두 가지입니다. stdio는 클라이언트가 실행하는 로컬 하위 프로세스와 통신하며, Streamable HTTP는 로컬과 원격 서버 모두에 쓸 수 있습니다.

| 전송            | 동작                                                                                                      | 맞는 경우                                            |
| :-------------- | :-------------------------------------------------------------------------------------------------------- | :--------------------------------------------------- |
| stdio           | 클라이언트가 서버를 로컬 하위 프로세스로 실행하고 줄 단위 JSON-RPC 메시지를 표준 입출력으로 주고받습니다. | 사용자 컴퓨터의 파일 같은 로컬 자원                  |
| Streamable HTTP | 서버가 POST를 받는 단일 엔드포인트를 두고 JSON 하나나 요청별 SSE 스트림으로 답합니다.                     | 로컬 HTTP 서비스나 여러 사람이 함께 쓰는 원격 서비스 |

[Streamable HTTP 명세](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http)는 서버가 모든 연결의 `Origin` 헤더를 검증하도록 요구합니다. DNS 리바인딩으로 웹 페이지가 로컬 서버를 조작하는 공격을 막기 위해서입니다. 로컬에서 HTTP로 띄울 때는 `127.0.0.1`에만 바인딩하고, 모든 연결에 적절한 인증을 구현하라고 권고합니다. `127.0.0.1` 바인딩은 외부 네트워크 노출을 줄일 뿐 같은 컴퓨터의 다른 프로세스를 막지 않습니다. [보안 모범 사례](https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/security_best_practices)는 로컬 MCP 서버가 클라이언트와 같은 권한으로 실행된다고 경고하므로, 서버 코드는 클라이언트가 할 수 있는 모든 일을 할 수 있습니다.

## 언제 MCP를 쓰지 않는가

MCP 자체는 보안 경계를 제공하지 않습니다(필자 해석). 서버가 위험한 도구를 노출하면 프로토콜을 지켜도 위험은 그대로입니다. 호스트가 승인 화면을 두더라도 사용자가 반복 승인에 익숙해지면 확인 단계가 형식이 되므로, 승인 범위를 줄이는 설계가 함께 필요합니다.

한 애플리케이션 안에서만 쓰는 함수 몇 개라면 공급자 API의 함수 호출만으로 충분합니다. 프로토콜 계층을 더하면 운영할 프로세스와 개정판 호환 문제가 늘어납니다. 개정판 사이의 호환은 자동이 아니므로, 구현 전에 대상 클라이언트가 지원하는 개정판과 전송을 먼저 확인합니다.

## 정리

같은 도구를 여러 애플리케이션에서 쓴다면 MCP 서버 하나를 만드는 편이 재사용 범위가 넓습니다. 이때 책임은 세 곳에 나뉩니다. 서버는 오해 없는 도구 계약과 입력 검증을 맡고, 클라이언트는 연결과 결과 검증을 맡고, 호스트는 사용자 동의와 최종 권한 판단을 맡습니다. MCP에 관한 주장에는 어느 개정판 기준인지를 함께 적습니다.

## References

- [Model Context Protocol, Architecture overview](https://modelcontextprotocol.io/docs/2026-07-28/learn/architecture) — 참여자 역할과 데이터 계층, 전송 계층 구분.
- [MCP Specification 2026-07-28, Key Changes](https://modelcontextprotocol.io/specification/2026-07-28/changelog) — 세션·`initialize` 제거, `server/discover` 추가, 샘플링 폐기 예정.
- [MCP Specification 2026-07-28, Tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools) — 도구 정의, 오류 처리, 보안 고려 사항.
- [MCP Specification 2026-07-28, Transports](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports) — stdio와 사용자 정의 전송.
- [MCP Specification 2026-07-28, Streamable HTTP](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http) — 로컬·원격 HTTP 전송, `Origin` 검증, 이전 개정판 호환.
- [Model Context Protocol, Build an MCP client](https://modelcontextprotocol.io/docs/2026-07-28/develop/build-client) — 클라이언트 구현 안내.
- [Model Context Protocol, Client Best Practices](https://modelcontextprotocol.io/docs/2026-07-28/develop/clients/client-best-practices) — progressive tool discovery.
- [Model Context Protocol, Security Best Practices](https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/security_best_practices) — 로컬 서버의 실행 권한과 공격 경로.
- [JSON-RPC 2.0 Specification](https://www.jsonrpc.org/specification) — 요청, 응답, 알림 구조.
- [Claude Docs, Tool use with Claude](https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview) — 함수 호출 왕복과 도구 정의 비용.
- [Anthropic, Building effective agents](https://www.anthropic.com/engineering/building-effective-agents) — 도구 설계와 agent-computer interface.
