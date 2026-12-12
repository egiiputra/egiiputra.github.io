---
title: 'PostgreSQL Indexing Strategies I Wish I Knew Earlier'
description: 'The indexes that actually get used, the ones that silently do not, and how to tell the difference.'
publishDate: 2025-05-12
tags: ['database', 'backend']
---

Adding an index is easy. Adding the *right* index is where the time goes, and
the feedback loop is slow enough that you can spend a long time on the wrong
one.

## Start with the query, not the table

An index is only useful if it matches the way the data is queried. So the
first step is to look at the actual queries, not at the columns that "seem
important".

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM bookings
WHERE location_id = $1 AND status = 'confirmed'
ORDER BY starts_at DESC
LIMIT 20;
```

This tells you what the planner is doing now, and how much work it is doing.
Without it, you are guessing.

## Composite indexes and column order

For a multi-column filter, the order of the columns in the index matters more
than most people expect. The rule is not arbitrary: equality conditions come
first, then the column used for ordering, then range conditions.

For the query above, an index on `(location_id, status, starts_at)` can be
used for the filter *and* the ordering, and the planner can satisfy the
`ORDER BY ... LIMIT` by walking the index and stopping early.

The same index in the order `(starts_at, location_id, status)` serves the
ordering but cannot use `location_id` to narrow the search, so it reads far
more rows than it needs to.

## Partial indexes for the common case

A lot of queries only ever touch a subset of the table. If 95% of the rows
are soft-deleted, an index over all of them is mostly wasted space.

```sql
CREATE INDEX bookings_active_location_idx
  ON bookings (location_id, starts_at)
  WHERE deleted_at IS NULL;
```

The index only contains live rows, so it stays smaller and hotter in cache.

## The one that is usually there: the covering index

If the query reads a couple of columns and the table row is wide, Postgres
may still be fetching the whole row to get them. `INCLUDE` adds those columns
to the index itself so the query can be answered entirely from the index.

```sql
CREATE INDEX bookings_covering_idx
  ON bookings (location_id, starts_at)
  INCLUDE (status, total_amount);
```

## Expression indexes for computed lookups

Sometimes you filter on a function of a column rather than the column itself,
and a plain index will not be used.

```sql
-- Won't use an index on lower(email)
CREATE INDEX users_lower_email_idx ON users (lower(email));
```

Now `WHERE lower(email) = $1` can use it.

## How to tell an index is working

`EXPLAIN ANALYZE` before and after is the only reliable answer. Look for the
index name in the plan, and compare the row count read against the row count
returned. A large gap means the index narrowed the search; a similar count
means the planner walked the table anyway.

There is also a blunt but useful signal: an index that never appears in any
plan is only costing you write performance and disk. Audit occasionally and
drop the ones that are dead weight.

> Every index is a trade. It speeds up reads and slows down writes, and it
> consumes memory. The goal is not "more indexes" — it is the right index for
> the queries you actually run.
