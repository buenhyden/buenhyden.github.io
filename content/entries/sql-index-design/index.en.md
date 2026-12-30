---
type: content/entry
status: active
locale: en
slug: sql-index-design
title: Look at the Query Before Choosing an Index Order
description: Compares index candidates by their equality conditions, sort order, rows returned, and write cost.
date: "2026-12-24"
updated: "2026-12-30"
draft: false
topic: tech
profile: tech-spec
numberCode: TECH-06
cover: /images/content/sql-index-design/cover.webp
content_kind: reference
content_subkind: concept-reference
techDomain: architecture
categories:
  - dev
tags:
  - sql
  - optimization
toc: true
comments: true
url: /en/entries/sql-index-design/
---

# Look at the Query Before Choosing an Index Order

## Overview

"Put the most selective column first" is not enough to decide the column order of a composite index. Even for the same table, the index you need depends on which conditions you query by, how you sort, and how many rows you fetch.

## Reader Question and Scope

How do you compare index candidates for a specific SQL query by their read benefit and write cost?

This article covers query conditions and sorting, execution plans, data distribution, and the cost of maintaining an index.

## Concepts and Connections

### Describe one query concretely

Suppose you fetch a user's 10 most recent pending orders. There are equality conditions on user_id and status, and a sort requirement on created_at. You need to write these requirements down together before you can compare candidates such as `(user_id, status, created_at)`. In a B-tree index, putting user_id and status first lets their equality conditions narrow the range to read, and reading that range backward by created_at returns the 10 most recent orders without a separate sort. This works because a B-tree stored in ascending order can also be scanned in reverse. Do not use a column's ratio of distinct values as a stand-in for the share of rows that match the condition.

### Check in the plan how much was read

In PostgreSQL, use the execution plan to check the index conditions and the filters applied afterward, the difference between estimated and actual rows, and any sort step. How many candidate rows were read and discarded matters more than the fact that an index was chosen. Actual row counts come from `EXPLAIN ANALYZE`, which really runs the query, so check the effect of running it first when the statement writes data or the environment is production.

## Conditions and Limits

### Record the read benefit and the maintenance cost together

If the table is small or the query returns many rows, a sequential scan can be reasonable. Adding an index also costs storage space and maintenance on writes. Choose a candidate only after comparing query plans against the actual data distribution. The order query in this article is a design example, and no speedup was measured.

## References

- [PostgreSQL 18 · Introduction to Indexes](https://www.postgresql.org/docs/18/indexes-intro.html)
- [PostgreSQL 18 · Multicolumn Indexes](https://www.postgresql.org/docs/18/indexes-multicolumn.html)
- [PostgreSQL 18 · Indexes and ORDER BY](https://www.postgresql.org/docs/18/indexes-ordering.html)
- [PostgreSQL 18 · Using EXPLAIN](https://www.postgresql.org/docs/18/using-explain.html)
