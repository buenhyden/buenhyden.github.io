---
type: content/entry
status: active
locale: en
slug: sli-slo-and-error-budgets
title: What to Define Before Setting a 99.9% Target
description: Defines success criteria, valid requests, and measurement windows before calculating an error budget.
date: "2026-12-29"
updated: "2026-12-30"
draft: false
topic: tech
profile: tech-spec
numberCode: TECH-10
cover: /images/content/sli-slo-and-error-budgets/cover.webp
content_kind: reference
content_subkind: concept-reference
techDomain: infra
categories:
  - dev
tags:
  - sli
  - slo
  - error-budgets
toc: true
comments: true
url: /en/entries/sli-slo-and-error-budgets/
---

# What to Define Before Setting a 99.9% Target

## Overview

If you set an availability target of 99.9%, you first need to explain 99.9% of what. The same number means something different depending on whether it measures the time a server stays up or the share of requests that succeed.

## Reader Question and Scope

How do success criteria, denominators, and error budget policies connect under a 99.9% target?

This article separates user-task success, request-based versus time-based calculations, and the decisions made when the error budget (the failures allowed within the target) runs out.

## Concepts and Connections

### The task the user needs to complete

For an order lookup, success can mean returning the required data within a latency bound, not just sending a successful HTTP status code. Write down which requests belong in the denominator and which outcomes count as failures. Do not automatically exclude failures users experienced just because an external service caused them.

### Keeping the denominator consistent

With a request-based service level objective (SLO) of 99.9% over 1,000,000 valid requests, the simple ratio allows 1,000 failed requests. With a time-based SLO, the denominator must be the observed time over the same period. Over a four-week window, 99.9% gives a budget of roughly 40 minutes out of 40,320 minutes, and you still have to define beforehand what counts as a bad minute. Converting a request-based budget directly into "minutes of downtime per month" hides traffic differences.

Suppose that budget is 1,000 failed requests and every request fails for 10 minutes. During a busy period at 100 requests per minute, those 10 minutes consume the entire budget. Overnight at 2 requests per minute, the same 10 minutes produce 20 failures, or 2% of the budget. Measured by time alone, both look like the same 10-minute outage. These numbers are hypothetical values used to show the calculation.

### When the counting window starts and ends

You can only calculate a budget after fixing the measurement window. The 1,000,000 requests above also belong to a defined period such as four weeks. With a rolling window that follows the trailing four weeks, a major outage at the end of a month does not disappear on the first day of the next month. Using week-based windows also keeps the number of weekends constant. With a calendar-month window, the budget resets on the first day of each month.

## Conditions and Limits

### What to do when the budget runs out

A service level indicator (SLI) is the measurement, an SLO is the target, and an error budget is the amount of failure permitted within that target. How a team reprioritizes releases and reliability work once the budget is exhausted is a policy decision the team agrees on. You also need to decide which emergency fixes are exempt and whether gaps in measurement count as success, failure, or excluded intervals.

The example policy in the Google SRE Workbook freezes changes and releases once the trailing four-week budget is exceeded, until the service meets its SLO again. Exceptions include priority-zero (P0) issues and security fixes. Teams do not have to copy that exact rule, but they should write down what stops, what is exempt, and when releases resume before the budget runs dry.

## References

- [Google SRE Workbook · Implementing SLOs](https://sre.google/workbook/implementing-slos/)
- [Google SRE Workbook · Example Error Budget Policy](https://sre.google/workbook/error-budget-policy/)
