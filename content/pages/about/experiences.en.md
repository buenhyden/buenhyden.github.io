---
type: content/about
status: active
locale: en
slug: experiences
title: "Career"
description: "Backend, platform, AI integration, data, and DevOps work at an accessibility services company and genomic analysis at a public health research institute."
date: "2026-10-23T09:00:00+09:00"
updated: "2026-12-29T09:00:00+09:00"
draft: false
tracks:
  - career
  - personal
  - study
antiHarvestContact:
  obfuscatedEmail: true
  requireInteraction: true
  hideRawMailtoInHtml: true
experiences:
  - id: accessibility-services-company
    track: career
    company: "Accessibility services company"
    designation: "Lead Engineer, Development Team — Backend / Platform, AI Integration, Data, DevOps, FDE"
    working_period: "2018.05–2024.09"
    year: "2018–2024"
    responsibilities:
      - "Developed REST APIs and content-management backends using Django, Flask, FastAPI, and Express.js."
      - "Configured cloud and on-premises services, Kubernetes deployments, CI/CD, and monitoring."
      - "Integrated STT engines and built ETL to analyze audio, STT, and delivery results."
      - "Integrated, deployed, and operated services in the environments of public institutions and exhibition venues (FDE)."
      - "Maintained accessibility services and documented incident response."
    relatedProjects:
      - incident-response-process
      - accessibility-translation-saas
      - content-platform-modernization
      - announcement-stt-analysis
      - emergency-alert-system
      - accessible-exhibition-guide
      - multi-cloud-observability
      - announcement-notification-ops
      - accessibility-content-studio
    relatedSkills:
      - infra-and-platform
      - backend-and-database
      - observability
      - modern-web
      - data-and-analysis
      - ai
  - id: public-health-research-institute
    track: career
    company: "Public health research institute"
    designation: "General Researcher"
    working_period: "2014.01–2017.03"
    year: "2014–2017"
    responsibilities:
      - "Preprocessed and analyzed DNA sequencing data using Samtools, Linux, and Python."
      - "Examined genetic-variant frequencies and differences between populations."
      - "Annotated variants using public databases as part of the institute's research."
    relatedProjects:
      - genomic-variant-analysis
    relatedSkills:
      - data-and-analysis
  - id: home-infrastructure-gitops
    track: personal
    company: "Personal Home Infrastructure & GitOps"
    designation: "Open-Source Homelab & Platform Maintainer"
    working_period: "2025.11–Present"
    year: "2025–2026"
    responsibilities:
      - "Maintain a 13-layer Docker Compose home infrastructure with selectable profiles in hy-home.docker."
      - "Operate a local multi-node Kubernetes & ArgoCD GitOps setup with k3d, Helm, and OpenBao in hy-home.k8s."
    relatedProjects:
      - hy-home-docker
      - hy-home-k8s
    relatedSkills:
      - infra-and-platform
      - observability
  - id: continuous-learning-and-writing
    track: personal
    company: "Technical Learning & Editorial Archive"
    designation: "Writer & Reproducible Study Maintainer"
    working_period: "2025.01–Present"
    year: "2025–2026"
    responsibilities:
      - "Maintain reproducible TIL logs and Python 3.13 / uv experiments in hy-home.Learned."
      - "Document AI agent memory, LLM evaluation harnesses, MCP protocols, and web design systems."
    relatedProjects:
      - hy-home-learned
      - project-template-standards
    relatedSkills:
      - ai
      - data-and-analysis
      - modern-web
  - id: semantic-search-tools
    track: personal
    company: "AI search and knowledge tools"
    designation: "Design and development"
    working_period: "2026.11–Present"
    year: "2026"
    responsibilities:
      - "Build vault-related-notes, an Obsidian plugin that finds notes with similar meaning in a Qdrant index."
      - "Develop a knowledge wiki that combines a local LLM, embeddings, and vector search with keyword search."
    relatedProjects: []
    relatedSkills:
      - ai
      - backend-and-database
  - id: data-science-program
    track: study
    company: "Data science training provider"
    designation: "Intensive Data Analysis & Machine Learning Program"
    working_period: "2017"
    year: "2017"
    responsibilities:
      - "Completed intensive coursework in Python data preprocessing, statistical analysis, and machine learning fundamentals."
    relatedProjects: []
    relatedSkills:
      - data-and-analysis
      - ai
  - id: ms-life-science
    track: study
    company: "Graduate school"
    designation: "M.S. in Life Science"
    working_period: "2015–2017"
    year: "2015–2017"
    responsibilities:
      - "Conducted genomic variant analysis and bioinformatics research."
    relatedProjects:
      - genomic-variant-analysis
    relatedSkills:
      - data-and-analysis
  - id: bs-molecular-life-science
    track: study
    company: "University"
    designation: "B.S. in Molecular Life Science"
    working_period: "2007–2013"
    year: "2007–2013"
    responsibilities:
      - "Studied molecular biology, biochemistry, and genetics."
    relatedProjects: []
    relatedSkills:
      - data-and-analysis
toc: false
comments: false
weight: 2
url: /en/about/experiences/
---

## Accessibility services company · May 2018–September 2024

As a lead engineer in the development team, I worked on Python/Node.js backends and service environments for B2G and B2B products, including content production, accessibility, and disaster alerts.

- Developed management and integration APIs with Django, Flask, FastAPI, and Express.js.
- Worked on Azure, NCP, and on-premises delivery, CI/CD, and Kubernetes configuration.
- Implemented OpenSearch queries, Celery/Redis jobs, and data synchronization.
- Integrated STT engines and analyzed recognition quality and delivery errors with ETL on audio and delivery results.
- Modeled data in MySQL and MongoDB and carried out a MySQL-to-MariaDB migration.
- Implemented access policies for each institution and partner-system integrations, and supported on-site adoption (FDE).
- Improved operations through Prometheus/Grafana monitoring and incident response manuals.

This adds up to 6 years and 5 months of development experience at the company. The [project pages](/en/projects/) describe individual contributions and outcomes.

## Public health research institute · January 2014–March 2017

I worked there as a general researcher, preprocessing and analyzing genomic data with Linux, Python, and Samtools. I examined variant frequencies and population differences and contributed variant annotations.

## Ongoing personal work

I maintain Compose home infrastructure and local Kubernetes/GitOps repositories, build knowledge tools with a local LLM and vector search, and study data pipelines, AI tools, and web interfaces. See [personal projects](/en/projects/) and my [GitHub profile](https://github.com/buenhyden) for current work.
