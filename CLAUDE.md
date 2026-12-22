# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Read first

- [`README.md`](README.md): what Colony is, related repositories, repository layout, links to the designs.
- [`DEVELOPMENT.md`](DEVELOPMENT.md): setup, folder structure and code conventions for this repo.
- Org-wide [CONTRIBUTING.md](https://github.com/colony-suite/.github/blob/main/CONTRIBUTING.md):
  workflow and **naming rules for issues, branches, PRs and commits**. Follow it for every branch
  and PR you create.
- [`design/README.md`](design/README.md): the design sources. They are the source of truth for
  layout, copy, colour, type and animation.

## Commands

Run from the repository root:

```bash
npm start                                     # dev server, :4200
npm run build                                 # production build, must pass
npm test                                      # Vitest via ng test
npx ng test --include src/app/app.spec.ts     # single spec file
```

## Architecture

- This repo (`colony-fe`, formerly `colony`) is the frontend only. The shared account backend is
  planned as a separate repo, `colony-be`. Each tool (cache, kit, ...) has its own repo.
- Angular 22 at the repo root, standalone components, auth backed by `colony-be` (see below). Deployed as a static bundle (VPS now, Lodge later).
- `src/app/` is split into `core/` (services, config, data), `components/<name>/` (shared UI) and
  `pages/<name>/` (routed screens, lazy-loaded from `app.routes.ts`). One folder per component, with
  its `.ts`, `.html` and `.css` together. Pages are added per issue, so `pages/` may not exist yet.
- Theme: a `light` or `dark` class on `<html>`, set by `ThemeService` and by the inline script in
  `index.html` (keep the two in step). The choice is saved in `localStorage` under `colony-theme`.
  Tokens are CSS variables in `src/styles.css`.
- In component CSS never write `.dark .x`: Angular's scoping stops it matching. Use `:host-context(.dark) .x`.
- Placeholders (GitHub, installer URL) belong in `src/app/core/site.config.ts`.
- Auth: `src/app/core/auth.service.ts` talks to `colony-be` at relative `/api/auth/*` URLs (dev:
  `proxy.conf.json` → `localhost:8080`). Sessions are HttpOnly cookies; never store tokens in JS. Keep
  calls same-origin, or Angular's XSRF header is not sent and every POST gets a 403.

## Brand

- Logo: lodge-lines mark. SVGs are in `design/logos/` and `public/logos/`.
- Slate & Clay: slate `#33404A`, clay `#C77D5B`, water `#9DB0BA`, off-white `#F7F4F0`, dark
  background `#1C2329`, dark clay `#D38C6A`, dark water `#6B7F8A`.
- Fonts: Fraunces for headings, Inter for body, JetBrains Mono in the terminal.

## Conventions that are easy to get wrong

- Branches are `colony-issue-<number>-<kebab-description>`, PR titles are
  `COLONY-ISSUE-<number>: <Description>`, and PRs target `develop`. Details are in the org-wide
  CONTRIBUTING.md.
- Product is pre-release: install and docs sections stay marked "Coming soon" until they are real.
- License is planned as MIT, but there is no `LICENSE` file yet.
