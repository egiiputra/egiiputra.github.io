---
title: 'Notes on Building a Frontend That Loads Quickly'
description: 'What actually moved the needle on load time, and what turned out not to matter much.'
publishDate: 2025-06-24
tags: ['performance', 'frontend']
---

I spent a long time optimising things that turned out not to matter, and then
did a few things that mattered a lot. This is a record of which was which.

## What did not matter much

**Meta tags and small inline scripts.** A few kilobytes of meta tags are not
worth an afternoon. The browser parses them instantly.

**Font optimisation, for now.** Swapping four font weights for two saved
almost nothing measurable, and it degraded the design. Weights matter more
than you would expect when a page renders a heading and a paragraph.

**Image compression below the point of visibility.** Going from 120 KB to 90 KB
per image is not perceptible. Past a certain size, the format matters far more
than the compression level — serving a WebP instead of a PNG is a different
order of magnitude.

## What mattered

**Shipping less JavaScript.** This was by far the largest single win. A
page that hydrated a component library was paying for that library on every
visit. Removing the framework from pages that did not need interactivity took
the JavaScript payload down by roughly three quarters.

The lesson generalises: every kilobyte of JavaScript is a kilobyte that must
be parsed, executed, and kept in memory, on every single visit.

**Not blocking the first paint.** Styles in the head, scripts deferred, and no
render-blocking request in the critical path. The page became interactive
while it was still loading images.

**Serving images the right size.** Responsive images with proper `srcset`
values meant a phone stopped downloading desktop-sized assets. Most of the
traffic on the site came from phones.

**Caching, properly.** Static assets are content-hashed, so they can be cached
for a year without a revalidation request. HTML is cached briefly, because it
needs to be revalidated.

## The measurement that changed my mind

The most useful thing I did was stop guessing and measure on a real device over
a real network, not a fast laptop on office wifi.

Two findings that surprised me:

- The largest contentful paint was delayed by a **font**, not by the page
  structure. The fix was to preload the one font file used above the fold and
  let the rest load normally.
- Interaction latency was dominated by one **large handler on a scroll
  event**, not by the size of the dataset it processed.

Neither would have been visible from a synthetic desktop profile.

> Optimise what the measurement points at. It is often not the thing you
> assumed was slow.

## The order I would work in now

1. Ship less JavaScript.
2. Serve correctly sized images in modern formats.
3. Remove render-blocking resources.
4. Cache static assets by content hash.
5. Only then reach for micro-optimisations.

Steps one through four produced most of the improvement. Step five is where I
had been spending my time, and it was the wrong place to start.
