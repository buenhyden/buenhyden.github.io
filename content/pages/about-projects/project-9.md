---
type: content/about
status: active
comments: false
date: "2026-10-23T09:00:00+09:00"
description: 콘텐츠 생성·편집·업로드·상태 관리와 외부 애니메이션 모듈을 연결했습니다.
draft: false
slug: project-9
stack:
  - Python
  - Django
  - Django REST Framework
  - MySQL
  - AWS
  - Azure
  - Nginx
  - Linux
title: 수어 콘텐츠 제작 플랫폼 개발
toc: false
updated: "2026-10-23T09:00:00+09:00"
url: /about/projects/project-9/
weight: 9
---

수어 영상 제작과 번역 작업을 위한 플랫폼 백엔드를 2019년 5월부터 2021년 1월까지 개발했습니다. 콘텐츠 생성·수정·검색·삭제 기능과 태그, 업로드, 작업 상태 관리 기능을 만들었습니다.

## 제작 흐름을 서버에 연결하기

외부 수어 애니메이션 관리 모듈과 연동하고 업로드된 파일을 감지해 데이터베이스를 갱신했습니다. AWS에서 개념 검증을 진행한 뒤 Azure에 서비스 환경을 구성했으며 Nginx의 가중치 기반 업스트림 구성을 다뤘습니다.

## 이후의 작업

제작 환경을 마련해 청각장애인 구성원이 콘텐츠별 번역 작업에 참여할 수 있게 했습니다. 이후 관리 기능과 검색·비동기 처리를 확장한 작업은 [플랫폼 고도화](/about/projects/project-3/)에서 정리했습니다.

[공개 프로젝트 기록](https://github.com/buenhyden/buenhyden/blob/main/README.md)

[전체 프로젝트](/about/projects/) · [경력](/about/experiences/)
