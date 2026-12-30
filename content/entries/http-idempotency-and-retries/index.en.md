---
type: content/entry
status: active
locale: en
slug: http-idempotency-and-retries
title: Is It Safe to Resend a Request After a Timeout?
description: Distinguishes HTTP idempotency from an application's own contract for handling duplicates.
date: "2026-10-23"
updated: "2026-12-30"
draft: false
topic: tech
profile: tech-spec
numberCode: TECH-05
cover: /images/content/http-idempotency-and-retries/cover.webp
content_kind: reference
content_subkind: concept-reference
techDomain: architecture
categories:
  - dev
tags:
  - http-protocol
  - api
toc: true
comments: true
url: /en/entries/http-idempotency-and-retries/
---

# Is It Safe to Resend a Request After a Timeout?

## Overview

If the connection drops before the server responds, you cannot conclude that the request failed. The server may have finished the work even though the client never received the result. A retry policy therefore has to consider both the HTTP method and what the operation actually does.

## Reader Question and Scope

When is it safe to resend an HTTP request that received no response?

This article covers the difference between an idempotent effect and an identical response, the application's contract for handling duplicates, and where to draw the line on retries for different errors.

## Concepts and Connections

### What idempotency means

In RFC 9110, a method is idempotent if the intended effect on the server of making the same request several times is the same as making it once. It does not mean that the response body and status code must be the same every time. PUT, DELETE, and the safe methods are defined as idempotent, but the implementation must also honor that meaning.

Consider an API that deletes a specific reservation. The first DELETE could remove the reservation and return 204, and the same request could then return 404. The responses differ, but the intended effect is the same: the reservation does not exist. This is one possible API contract, not a rule that DELETE responses must follow this order.

### POST needs a separate contract

To resend a request such as one that creates a reservation, you need a way to recognize the same operation and a decision about how to handle duplicates. The application's contract also covers how long to keep a key, what to do when the same key arrives with different content, and what to return when a retry arrives while the first request is still being processed. Changing the method name alone does not solve this problem.

## Conditions and Limits

### Decide which errors not to retry

Temporary connection failures need different handling from input and authorization errors. Set the wait time, the number of attempts, and the overall time limit, and document the conditions under which a client may retry.

## References

- [RFC 9110 · Idempotent Methods (§9.2.2)](https://httpwg.org/specs/rfc9110.html#idempotent.methods)
