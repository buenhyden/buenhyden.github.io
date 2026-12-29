---
type: content/project
status: active
locale: ko
slug: announcement-stt-analysis
legacySlug: project-4
title: "음성 안내 데이터 분석과 매칭 개선"
description: "음성·STT·발송 결과를 비교해 오류를 분류하고 반복 분석을 자동화했습니다."
date: "2026-10-23T09:00:00+09:00"
updated: "2026-12-29T09:00:00+09:00"
draft: false
domain: "Data & Analysis"
period: "2022.08–2024.09"
year: "2024"
role: "음성·STT 데이터 분석 및 자동화"
stack:
  - "Python"
  - "Pandas"
  - "Jupyter Notebook"
  - "Requests"
  - "cron"
  - "NCP"
  - "Linux"
relatedSkills:
  - data-and-analysis
  - backend-and-database
relatedEntries: []
relatedExperiences:
  - accessibility-services-company
toc: false
comments: false
weight: 4
url: /projects/announcement-stt-analysis/
---

음성 안내가 들어온 뒤 어떤 문장으로 인식되고 어떤 콘텐츠 템플릿으로 연결됐는지 확인했습니다. 2022년 8월부터 2024년 9월까지 음성 안내 알림 서비스의 음성·STT 결과를 분석하고 매칭 로직을 개선했습니다.

## 분석에서 코드 수정까지

음성 파일과 STT 결과를 비교해 오발송·미발송 유형을 분류했습니다. 검색과 변수 치환에서 생기는 오류를 찾아 백엔드 로직을 수정했고 cron 기반 ETL과 보고서 자동화로 반복 분석의 흐름을 정리했습니다.

## 결과

분석 리드타임은 약 25% 줄었습니다. 분석 결과를 별도 보고서에만 남기지 않고 매칭·발송 로직을 고치는 데 연결했습니다.

[전체 프로젝트](/projects/) · [경력](/about/experiences/)
