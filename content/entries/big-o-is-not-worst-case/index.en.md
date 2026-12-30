---
type: content/entry
status: active
locale: en
slug: big-o-is-not-worst-case
title: Big O Does Not Mean Worst Case
description: Separates the cost you look at from the bound you put on it, and checks asymptotic notation with insertion sort and a growing array.
date: "2026-12-30"
draft: false
topic: learning
profile: study-note
numberCode: LEARNING-01
cover: /images/content/big-o-is-not-worst-case/cover.webp
content_kind: note
content_subkind: learning-note
categories:
  - learning
tags:
  - algorithms
  - complexity
  - mental-model
toc: true
comments: true
url: /en/entries/big-o-is-not-worst-case/
---

# Big O Does Not Mean Worst Case

## The Question

When you first learn about complexity, it is easy to memorize pairs: worst case is O, best case is Ω, average case is Θ. Then the sentence "the worst-case cost of insertion sort is Θ(n²)" looks wrong. The sentence is right. The memorized pairs are wrong.

## Two Separate Choices

A statement about complexity makes two different choices.

1. **Which cost to look at.** There are many inputs of size n. The slowest one gives the worst case and the fastest one gives the best case. An expected value over an assumed distribution of inputs gives the average case.
2. **Which bound to put on that cost.** For large enough n and up to a constant factor, O bounds it from above, Ω bounds it from below, and Θ does both.

The first choice fixes one function of n. The second describes how large that function is. That is why any of the three notations can be used with any of the costs.

## Checking with Insertion Sort

I counted comparisons in an insertion sort that takes items from the front and moves each one into place.

|     n | Already sorted | Reversed |
| ----: | -------------: | -------: |
|    10 |              9 |       45 |
|   100 |             99 |    4,950 |
| 1,000 |            999 |  499,500 |

The sorted array is the best case with n-1 comparisons. The reversed array is the worst case with n(n-1)/2.

- The best-case cost is Θ(n). It is both O(n) and Ω(n).
- The worst-case cost is Θ(n²). It is both O(n²) and Ω(n²).

"Insertion sort is O(n²)" is also true. It says that no input needs more than a constant multiple of n². But O is only an upper bound, so O(n³) would not be false either. To say that the growth rate is exactly that, use Θ.

## Average Is Not Amortized

Take an array that doubles its size when an append finds no room. Starting with an empty array of capacity 1, I appended 1,000 items and counted how many items each resize copied.

- All resizes together copied 1,023 items, about 1.02 per append.
- The slowest single append copied 512 items.

The total cost of the most expensive sequence of operations, divided by their number, is the amortized cost. For append it is Θ(1), because however many items you append, the total copied stays below twice their number. Unlike the average case, it assumes no probability for the inputs. Whatever order the 1,000 items come in, the total is the same.

A constant amortized cost does not mean that every append is fast. The one that copies 512 items really happens. Where a limit on response time matters, the amortized cost alone is not enough to choose by.

## Use and Limits

When I write down a complexity, I check these in order.

1. What counts as one step: a comparison, a copy, or a memory access?
2. Which cost is meant: worst, average, best, or amortized?
3. Is only the upper bound known, or both sides?

Asymptotic notation describes only the shape as n grows. For small inputs, constants and caches can matter more, so real speed has to be measured.

## Questions to Try Again

- What are the best-case and worst-case costs of binary search in a sorted array, each written with Θ?
- If the array grows by 100 slots instead of doubling, how does the amortized cost of append change?

## References

- [Introduction to Algorithms, Fourth Edition · MIT Press](https://mitpress.mit.edu/9780262046305/introduction-to-algorithms/)
