---
type: content/entry
status: active
locale: en
slug: schema-evolution-compatibility
title: Changing One Field Does Not Change Every Consumer at Once
description: Explains the directions of schema compatibility and why past data and application meaning need separate checks.
date: "2026-12-25"
updated: "2026-12-30"
draft: false
topic: tech
profile: tech-spec
numberCode: TECH-08
cover: /images/content/schema-evolution-compatibility/cover.webp
content_kind: reference
content_subkind: concept-reference
techDomain: architecture
categories:
  - dev
tags:
  - data-engineering
  - event-streaming
toc: true
comments: true
url: /en/entries/schema-evolution-compatibility/
---

# Changing One Field Does Not Change Every Consumer at Once

## Overview

The service that produces events and the services that read them are not deployed at the same moment. When you add a field or change what an existing field means, you have to consider both the deployment order and the data already stored.

## Reader Question and Scope

When producers and consumers are not deployed together, how do you decide which schema changes are safe?

This article covers the direction of compatibility, the set of versions to check, and the difference between format and business meaning.

## Concepts and Connections

### Whose schema is the new one

In Confluent Schema Registry, backward compatibility means that a consumer with the new schema can read data written with the previous schema. Forward means that a consumer with the previous schema can read new data, and full guarantees both directions. Which changes are actually allowed depends on the format, such as Avro, Protobuf, or JSON Schema, and on the configuration.

The direction also decides the deployment order. If only backward compatibility is guaranteed, consumers with the previous schema may not be able to read new data, so you upgrade all consumers before producers start writing with the new schema. If only forward compatibility is guaranteed, you upgrade the producers first. Consumers with the new schema may then be unable to read older data, so you make sure that the remaining older data does not reach them before you upgrade the consumers. With full compatibility, you can upgrade producers and consumers independently within the range of versions that was checked.

### Is checking only the previous version enough

`BACKWARD`, the default type in Schema Registry, compares only against the previous version. Types with transitive in their name, such as `BACKWARD_TRANSITIVE`, compare against every registered earlier version.

Suppose you add a `currency` field to order events written in Avro. If you define a default value with it, a consumer with the new schema reads older events that lack the field by using that default. Without a default value, reading them fails. Now suppose the version after that removes the default value. The check against the previous version passes, because events of the previous version already contain `currency`. This schema, however, cannot read events of the first version, which had no `currency`. With `BACKWARD_TRANSITIVE`, the comparison with the first version would reject this change.

If you reread past events or still have consumers on several versions, checking only the previous version is not enough. Decide which versions must stay readable, and choose a type that checks that range.

## Conditions and Limits

### The meaning can change even when the format does not

If you change a numeric field from Korean won to thousands of won, the type check passes but the interpretation changes. This is why you have to check the application's meaning, the deployment order, and the reprocessing plan separately from the schema check. This unit change is a hypothetical example, not a record of an actual pipeline failure.

If you have to change the unit, one option is to add a new field whose name states the unit instead of changing the meaning of the existing field. Producers write both fields for a while. Before you remove the old field, check two things: that every consumer has moved to the new field, and that nobody needs to reread older events that carry only the old field. Events that have expired or that you have migrated to the new form no longer need to be reread. Check compatibility and the deployment order again when you remove the field.

## References

- [Confluent · Schema Evolution and Compatibility](https://docs.confluent.io/platform/current/schema-registry/fundamentals/schema-evolution.html)
- [Apache Avro · Schema Resolution](https://avro.apache.org/docs/1.12.0/specification/#schema-resolution)
