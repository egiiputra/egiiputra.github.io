# personal-web

A simple personal website built with [Astro](https://astro.build). All content
lives in plain JSON and Markdown files — no CMS, no database.

The default content is derived from [`cv.tex`](./cv.tex).

## Content

| File | Purpose |
| --- | --- |
| `src/data/profile.json` | Name, title, location, email, social links |
| `src/data/about.md` | Markdown "About" section |
| `src/data/experience.json` | Work history |
| `src/data/projects.json` | Projects |
| `src/data/education.json` | Education |
| `src/data/skills.json` | Skill groups |
| `src/data/certifications.json` | Certifications |
| `src/data/id/*` | Indonesian translations of the files above |
| `src/i18n/ui.ts` | UI strings (nav, headings, buttons) for each locale |
| `src/content/blog/*.md` | Blog posts (Astro content collection) |

Edit these files to update the site — no component changes required.

> The email and social links in `profile.json` are placeholders copied from the
> template. Update them with your real details.

## Pages

| Route | Source | Purpose |
| --- | --- | --- |
| `/` | `src/pages/index.astro` | Home page with section anchors |
| `/projects` | `src/pages/projects/index.astro` | Project list |
| `/projects/[slug]` | `src/pages/projects/[slug].astro` | Project detail |
| `/blog` | `src/pages/blog/index.astro` | Blog index |
| `/blog/[slug]` | `src/pages/blog/[slug].astro` | Blog post |

English lives at the root (`/`); Indonesian is served under `/id`. Both locales
render the same views from `src/views/`, so edit those to change layout. UI text
comes from `src/i18n/ui.ts`, and locale-aware data is loaded through
`src/i18n/content.ts`. Astro's i18n config is in `astro.config.mjs`.

Blog posts are localized per locale. English is the default (`lang: en`); an
Indonesian translation uses a `<slug>.id.md` filename, sets `lang: id`, and sets
`routeSlug` to the English post's slug so both share the same URL.

## Blog posts

Blog posts live in `src/content/blog/` as Markdown files. The collection schema
is defined in `src/content.config.ts`:

```md
---
title: 'Your post title'
description: 'A short summary shown on the index page.'
publishDate: 2025-11-18
tags: ['backend']
lang: en
---
```

Frontmatter is validated at build time — a missing or malformed field fails
the build rather than rendering a broken page. Set `draft: true` to keep a post
out of the published list. For a translation, add the `lang` and `routeSlug`
fields as described above.

## Scroll animations

Elements marked with `data-reveal` fade and rise into view once, driven by an
`IntersectionObserver` in `src/components/Reveal.astro`. Groups marked with
`data-reveal-group` stagger their children. Animations are disabled for
visitors who prefer reduced motion.

## Commands

| Command | Action |
| --- | --- |
| `npm install` | Install dependencies |
| `npm run dev` | Start the dev server at `localhost:4321` |
| `npm run build` | Build the production site to `./dist` |
| `npm run preview` | Preview the production build locally |

## Deployment

Pushing to `main` triggers `.github/workflows/deploy.yml`, which builds the site
and publishes it to GitHub Pages.

One-time setup:

1. Push this repository to GitHub.
2. In **Settings → Pages**, set **Source** to **GitHub Actions**.
3. Push to `main` (or run the workflow manually from the Actions tab).

The workflow uses `actions/configure-pages` to inject the correct `site` and
`base` values, so the site works whether it is served from a user page
(`user.github.io`) or a project page (`user.github.io/repo`).

### Local build with a custom base

To reproduce the GitHub Pages build locally:

```sh
SITE_URL=https://user.github.io BASE_PATH=/personal-web npm run build
```
