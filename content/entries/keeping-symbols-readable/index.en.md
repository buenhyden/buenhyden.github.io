---
type: content/entry
status: active
locale: en
slug: keeping-symbols-readable
title: The Notes I Made Safe and Unreadable
description: A build log about a tool that turns outside reports into Markdown notes, how its safe symbols spoiled the text, and how I fixed it.
date: "2026-12-30"
draft: false
topic: making
profile: build-log
numberCode: MAKING-01
cover: /images/content/keeping-symbols-readable/cover.webp
content_kind: note
content_subkind: build-log
categories:
  - project
tags:
  - obsidian
  - data-ingestion
  - knowledge-management
toc: true
comments: true
url: /en/entries/keeping-symbols-readable/
---

# The Notes I Made Safe and Unreadable

## What I Wanted to Build

Some reports are made for me several times a day. The originals are Google Docs, and I wanted to read them as Markdown notes in Obsidian. So I built a small tool that fetches each document and saves it as a note. The first version was ready on December 25, 2026, and it began to receive real reports on the 28th.

What worried me was the symbols in the text. The reports contain headlines and quotes from outside articles. Two brackets in a row can become a link to a note, and two braces can become template syntax. Text written by someone else should not act as syntax inside my notes.

## First Attempt: Character Codes for Every Symbol

At first I replaced every symbol that might be risky with an HTML character code. `[` was saved as `&#91;`, and `_` as `&#95;`. They turn back into the original symbols when the note is rendered, so I saw no problem.

Reading the notes showed otherwise. In the editor, `[속보]`, the Korean label for breaking news, appeared as `&#91;속보&#93;`. I counted 142 notes I had already received and found 3,140 of these codes, of 14 kinds. In 28 places bold text did not close properly, so the asterisks stayed visible.

The notes were stored safely, and I could not read them.

## The Fix: Only Where a Symbol Acts

A symbol is not risky in itself. Its position makes it syntax. The tilde in `10~20` is just a character, while two in a row, `~~`, start a strikethrough. The underscore in `run_id` can stay as it is, because it stands inside a word.

So I turned the rule around. Only a symbol in a position where it would act as syntax gets a backslash, and everything else stays as written. Where two brackets in a row would become a link to a note, a backslash goes in front of each.

| Original | As first saved   | After the fix |
| -------- | ---------------- | ------------- |
| `[단독]` | `&#91;단독&#93;` | `[단독]`      |
| `run_id` | `run&#95;id`     | `run_id`      |
| `10~20`  | `10&#126;20`     | `10~20`       |

The bold text needed a separate fix. When bold text ends in a symbol and a letter follows directly, an invisible joining character goes inside the asterisks.

After changing the rule, I used it to remake the notes this tool had already received.

## What the Tests Missed

All automated tests passed. I still picked one note from each of the six kinds of report and compared it with its original document. All 1,005 paragraphs were there and in order.

The comparison found a different problem. Three article addresses had stayed plain text instead of becoming links. Across all notes there were seven, in five notes. Two newspapers put their article numbers into the address under the names `code` and `key`, and my tool took these for credentials and blocked the links.

I did not remove the rule that blocks them. The exception covers only addresses with exactly the form of these two newspapers' articles, where the values are numbers in the expected pattern. Any other address that uses the same names still does not become a link.

## What Remains

The comparison covered only the text and its order. I did not compare white space, markup or heading levels, and I looked at only one note on screen. When a report arrives in a new form, a symbol may act as syntax in yet another position.

If I build a similar tool again, I will change the order. Before deciding on a safety rule, I will carry one real document all the way through and read the result first.
