---
type: content/entry
status: active
locale: en
slug: transaction-boundaries
title: How Much Belongs in One Transaction?
description: Separates changes that must succeed together from side effects outside the database.
date: "2026-12-25"
updated: "2026-12-30"
draft: false
topic: tech
profile: tech-spec
numberCode: TECH-07
cover: /images/content/transaction-boundaries/cover.webp
content_kind: reference
content_subkind: concept-reference
techDomain: architecture
categories:
  - dev
tags:
  - databases
  - concurrency
toc: true
comments: true
url: /en/entries/transaction-boundaries/
---

# How Much Belongs in One Transaction?

## Overview

Suppose you reduce stock and then record a reservation. If only one of the two is saved, the reservations and the stock no longer match. Transaction boundaries should be set by business rules like this one. Being in the same function is not a good reason to group statements, and one API call is not automatically one transaction.

## Reader Question and Scope

Where do you draw the line between data changes that must succeed together and effects outside the database?

This article covers business invariants, atomicity and concurrent execution, and the boundary for failures and retries of external notifications.

## Concepts and Connections

### Write down the state that must hold first

The rule in this example is: "When a reservation is confirmed, the stock must also reflect that quantity." If both changes are in the same database, you can handle them in one transaction and check that a failure partway through reaches the caller and causes a rollback. When you use an ORM, also check that no code catches an exception inside the transaction and returns as if it had succeeded. If the transaction manager never learns of the failure, it can commit only the earlier change.

### Atomicity and concurrency are different questions

Even if you group the two changes, reservations that arrive at the same time can read the same stock. In Read Committed, PostgreSQL's default isolation level, computing the new stock from the value you read and saving it can lose one of the deductions. In this example, one option is to put the check and the deduction in a single statement, such as `UPDATE ... SET stock = stock - :qty WHERE id = :id AND stock >= :qty`, and to create no reservation if no row was updated. Locks and constraints are also tools for this problem.

You can also raise the isolation level. In PostgreSQL, Repeatable Read raises an error when you try to update a row that another transaction changed and committed after yours began. Serializable additionally raises an error in situations that would produce a result that running the transactions one at a time could not. After such a serialization failure (SQLSTATE 40001), run the whole transaction again, including its reads. Only then can it decide again from values that include the change committed first.

## Conditions and Limits

### A rollback does not unsend a notification

A database commit and sending an external notification are not one atomic operation. If you send the notification first and then commit, a failed commit leaves a notification for a reservation that does not exist. If you commit first and then send, a crash in between or a failed send leaves a reservation with no notification.

If a notification must not be lost, one option is the Transactional Outbox: record the notification in a table in the same transaction as the reservation, and let a separate process read it and send it after the commit. Even then the same notification can go out twice, so the design has to filter out or tolerate duplicates.

## References

- [PostgreSQL 18 · Transactions](https://www.postgresql.org/docs/18/tutorial-transactions.html)
- [PostgreSQL 18 · Transaction Isolation](https://www.postgresql.org/docs/18/transaction-iso.html)
- [Spring Framework · Rolling Back a Declarative Transaction](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/rolling-back.html)
- [Microservices.io · Transactional outbox](https://microservices.io/patterns/data/transactional-outbox.html)
