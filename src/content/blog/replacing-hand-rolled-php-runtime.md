---
title: 'Replacing a Hand-Rolled PHP Runtime With serversideup/php'
description: 'How a Laravel Dockerfile went from a manually assembled nginx + php-fpm image to a single maintained base image, and the nginx gotcha that came with it.'
routeSlug: replacing-hand-rolled-php-runtime
publishDate: 2025-12-10
tags: ['docker', 'laravel', 'devops']
---

The production stage of our Dockerfile had grown into a small project of its own.
It started from `php:8.4-fpm-alpine`, then installed nginx with `apk`, added
supervisor to keep both processes alive, compiled extensions with
`docker-php-ext-install`, and shipped a handful of config files to tie it all
together. It worked, but every base-image bump meant re-checking whether the
manual pieces still lined up.

The change that finally paid off was deleting most of it.

## The problem with assembling the runtime yourself

When you build a runtime from a bare PHP image, you own every moving part. The
nginx config is yours to maintain, the supervisor config is yours, and the
extension list is compiled on every build. None of that is wrong — but it is
surface area, and surface area is where build breaks hide.

The production stage was doing exactly that:

```dockerfile
FROM php:8.4-fpm-alpine3.21

RUN apk add --no-cache nginx supervisor \
  && docker-php-ext-install pdo pdo_mysql opcache mbstring
```

Two process supervisors, a hand-written `nginx/default.conf`, a
`supervisord.conf`, and a healthcheck script — all there to approximate what a
maintained PHP web image already gives you.

## Switching to a web-server image

The replacement is `serversideup/php:8.4-fpm-nginx-alpine`. It bundles nginx and
php-fpm under s6-overlay, and already includes opcache and mbstring. The stage
collapses to almost nothing:

```dockerfile
FROM serversideup/php:8.4-fpm-nginx-alpine
```

With that, the `apk add nginx supervisor` line, the extension compilation, the
supervisor config, and the standalone healthcheck script all disappear. In
numbers, the pull request was roughly 121 lines added for 216 removed — a net
deletion.

## Centralising PHP configuration

Settings that used to be scattered across `PHP_*` environment variables now live
in one file, `docker/php.ini`, loaded as
`/usr/local/etc/php/conf.d/zzz-app.ini` so it overrides the image defaults:

```ini
max_execution_time = 60
display_errors = Off
memory_limit = 256M
upload_max_filesize = 100M
post_max_size = 100M
opcache.enable = 1
opcache.max_accelerated_files = 4000
opcache.revalidate_freq = 0
```

The `zzz-` prefix is deliberate: config files load alphabetically, and a name
that sorts last wins. It is the cheapest way to make one file authoritative
without editing the image.

## Moving the entrypoint into the init hook

The custom entrypoint became `docker/entrypoint.d/60-bagipakai-init.sh`, which
runs inside the image's existing init sequence. It clears caches, generates the
app key, and warms the config, route, view, and event caches. One small
correctness fix rode along: `chown` now runs only when the container is root, so
the script does not fail under the non-root user it actually runs as.

## What we were careful to keep

A migration like this is only safe if the behaviour you depend on is unchanged.
The invariants worth naming:

- The container still listens on **port 80**, so the deploy platform's port
  mapping did not change.
- It still runs as **non-root** (`www-data`).
- The app stays at `/var/www`, preserved through `APP_BASE_DIR` and
  `NGINX_WEBROOT`, so the platform's volume layout keeps working.
- Hashed assets stay `Cache-Control: public, max-age=31536000, immutable`.
- The RSA key for password encryption is still generated idempotently, and the
  key directory is created in the image as `www-data` so an empty named volume
  inherits the right ownership.
- `HEALTHCHECK_PATH=/up` keeps the built-in healthcheck pointed at the right
  route.

We also dropped the queue worker entirely. There are no `app/Jobs` in this
application and `QUEUE_CONNECTION=sync`, so a supervisor process was supervising
nothing.

## The gotcha: the image silently replaced our nginx config

Here is the part worth its own paragraph. Moving to `serversideup/php` removed
our custom `docker/nginx/default.conf` along with the rest of the hand-built
setup. The image provides a working default site, so everything came up green —
`/up` returned 200, `/` returned 200, the healthcheck reported healthy.

But "working" is not the same as "behaving the way it did before". The custom
server block carried things the default site did not:

- `Cache-Control: immutable` on `/build/` hashed assets,
- a `try_files $uri =404` so a missing build file returns an nginx **404**
  instead of falling through to a Laravel page,
- `client_max_body_size 100M` for uploads,
- the `fastcgi_pass` and `root` wiring.

So a follow-up change restored the nginx config and, critically, made the image
actually use it:

```dockerfile
COPY docker/nginx/default.conf /etc/nginx/conf.d/default.conf
```

The image's `enable_nginx_site` step reuses a config that already exists at that
path rather than generating its own. The init log confirms it:

```
NOTICE (init-webserver-config): /etc/nginx/conf.d/default.conf already exists,
so we'll use the provided configuration.
```

After that, hashed assets were immutable again, missing `/build/*` files returned
a real nginx 404, and uploads were no longer capped by the image default.

## The lesson

Adopting a maintained base image is a clear win — less to build, less to break.
But when an image "just works", it can also be quietly substituting its own
defaults for yours. Treat the init logs as part of the review: the line telling
you it reused your config is the same line that tells you when it did not.

Delete what you do not need, keep an explicit list of the behaviour you depend
on, and verify each item against the running container — not against the fact
that the health check is green.
