---
title: 'Designing a Docker Compose Setup That Survives Team Growth'
description: 'How to structure a Compose file so that adding a service does not mean rewriting the one you already have.'
publishDate: 2025-11-18
tags: ['devops', 'docker']
---

The first Compose file you write is always for one person. It works, it starts
with a single command, and there is nothing wrong with it. The trouble starts
the moment a second person needs to run the project.

## The problem with a single flat file

A flat Compose file tends to grow like this. Everything sits at the top level:
one database service, one application service, a Redis instance, a queue
worker, and a handful of shared networks. The first person to need a slightly
different configuration copies the whole file and edits their copy.

Within a month you have `docker-compose.yml`, `docker-compose.dev.yml`, and
`docker-compose.prod.yml`, and the differences between them are three lines
scattered across three hundred. Nobody can say what the actual difference is
without diffing all three.

## Split by concern, not by environment

The fix is to split the file by *what a service is* rather than *who is running
it*. A shared base holds the common networks and the pieces every environment
needs; per-service files hold the service definition itself.

```yaml
# docker-compose.base.yml
services:
  app:
    build:
      context: .
    depends_on:
      - db
    networks:
      - internal

  db:
    image: postgres:17-alpine
    volumes:
      - pgdata:/var/lib/postgresql/data
    networks:
      - internal

networks:
  internal:
    driver: bridge

volumes:
  pgdata:
```

The service definition lives in exactly one place. An environment-specific file
then only contains what genuinely differs:

```yaml
# docker-compose.override.yml
services:
  app:
    volumes:
      - .:/app
    environment:
      APP_ENV: development
```

Because `override` files are merged automatically by Compose, a developer runs
`docker compose up` and gets the right stack, while production runs
`docker compose -f docker-compose.base.yml up` and gets only what belongs in
production.

## What this buys you

The benefit is not tidiness for its own sake. It is that a change to the
application service is made once, in one file, and every environment picks it up
on the next pull. When you need to answer "does staging have the Redis
password set?", the answer is a single file rather than an archaeology dig
through four Compose files.

> Keep the base file small enough that reading it top to bottom still tells you
> how the system fits together. If it grows past a few hundred lines, the
> services have probably outgrown being one application.

## A checklist before you split

- Every service has an explicit `image` or `build` — no implicit pulling.
- Each service names the networks it joins. Compose connects everything by
  default, which is convenient until you want a database that is not reachable
  from outside.
- Persistent data lives in named volumes, never in a bind mount that points
  into the source tree.
- Secrets come from the environment, not from a committed `.env` file.

Split the file before you need the third environment. You will know it is time
when two people send you their own copy of the Compose file and you cannot tell
which one is right.
