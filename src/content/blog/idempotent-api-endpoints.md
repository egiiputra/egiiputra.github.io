---
title: 'Idempotent API Endpoints Are Harder Than They Look'
description: 'Why retrying a request should not create a second record, and how to make that true by construction.'
publishDate: 2025-10-29
tags: ['api', 'backend']
---

A client sends a request. The server is slow. The client times out. The client
retries. The server was actually working the whole time, and now there are two
records.

This is the most common bug in systems built on HTTP, and it is rarely the
client's fault.

## Why the obvious fix is not enough

The instinct is to check whether the record already exists before creating it.
Look up by the client's identifier, find the existing row, return it.

That works right up until two requests arrive at the same moment. Both look
up, both find nothing, both insert. The check and the write need to be the
same operation, and a "does it exist?" query followed by a separate insert is
never the same operation.

## Keys that make it structural

The durable fix is to make the identity of the request part of the data rather
than part of the flow.

**1. Let the client supply the identifier.** Every request carries a unique
key, generated on the client and stable across retries:

```http
POST /bookings
Idempotency-Key: 8f14e45f-ea6c-4f3d-9c2b-1a2b3c4d5e6f
```

**2. Store the key with the record.** A unique index on that column is what
makes the guarantee enforceable by the database rather than by convention.

**3. Return the original result for a repeat.** When the same key arrives
again, do not re-run the work — return the response you already produced,
including its original status code. The client gets what it asked for, and the
server does no work twice.

```sql
CREATE UNIQUE INDEX bookings_idempotency_key_unique
  ON bookings (idempotency_key);
```

The insert attempt is what decides who wins. The second request loses the
race, catches the constraint violation, looks up the row the first request
created, and returns it.

## The parts people forget

**Different keys, same intent.** A client that generates a fresh key on every
retry has not solved anything — it has just moved the problem. The key has to
survive the retry, which means it lives with the pending operation, not with
the HTTP request.

**The window matters.** If you keep idempotency keys forever the table grows
without bound. Keep them longer than your longest retry window and then
expire them. A day is usually generous.

**Partial failures.** If the request failed halfway through and you never
persisted a result, the key is recorded with no response attached. The retry
should be allowed to proceed rather than being rejected as a duplicate.

> Store the outcome, not just the fact that a request happened. A key with no
> result attached tells the next caller nothing useful.

## The payoff

Once this is in place, retries become free. The client can retry as
aggressively as it likes, the network can drop packets, and the server can
restart mid-request. The invariant holds: **one logical operation, one
effect.**

That is worth the extra column and the extra lookup.
