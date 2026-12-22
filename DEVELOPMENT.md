# Development

How to work on `colony-fe`, the Colony website. Until December 2026 this repository was called
`colony` and the app lived in a `colony-fe/` subfolder. It now sits at the repository root.

## Setup

Needs Node 20 or newer (developed on Node 26) and npm.

```bash
npm install
npm start                                     # dev server, http://localhost:4200
npm run build                                 # production build into dist/colony; must pass
npm test                                      # unit tests (Vitest, via ng test)
npx ng test --include src/app/app.spec.ts     # one spec file
```

Login and signup talk to [`colony-be`](https://github.com/colony-suite/colony-be). Run it on
`http://localhost:8080` (see its README); `npm start` proxies `/api` there through `proxy.conf.json`, so
the browser sees one origin and the session cookies and CSRF header work. In production the reverse proxy
must serve `/api` from the same origin as the site. Without the backend the site still runs, logged out.

## Workflow and naming

The workflow (issue, branch from `develop`, PR into `develop`) and the naming rules for issues,
branches, PRs and commits are shared by every Colony repository. They live in the org-wide
[CONTRIBUTING.md](https://github.com/colony-suite/.github/blob/main/CONTRIBUTING.md).

This repository uses the prefix `COLONY` and the label `colony`:

- Issue: `COLONY-ISSUE: <Description>`
- Branch: `colony-issue-<number>-<short-kebab-description>`
- PR: `COLONY-ISSUE-<number>: <Description>`, into `develop`

The first two PRs (#1, #7) went straight to `main`, because `develop` did not exist yet. From
PR #9 on, everything targets `develop`.

## Folder structure

```
.
├── .github/workflows/        Claude Code workflows
├── design/                   design sources (source of truth)
│   ├── website/              landing, Tools, Docs (+ tablet/phone previews)
│   ├── login-signup/         Pond scene log in / sign up
│   └── logos/                lodge-lines logo SVGs
├── public/                   static files copied as-is
│   └── logos/                logo SVGs used by the app
├── src/                      the website (Angular 22)
│   ├── index.html            fonts and the early theme script
│   ├── styles.css            Slate & Clay tokens (CSS variables), base styles
│   └── app/
│       ├── core/             services, config and data (theme, site config, tools)
│       ├── components/       shared UI, one folder per component
│       ├── pages/            routed screens, one folder per page
│       └── app.*.ts          root component, config and routes
├── angular.json, package.json, tsconfig*.json
├── CLAUDE.md                 guidance for Claude Code
├── DEVELOPMENT.md            this file
└── README.md                 project overview
```

Rules of thumb:

- One folder per component or page, holding its `.ts`, `.html` and `.css` together.
- Folder and file names are lowercase kebab-case (`site-nav/site-nav.ts`).
- Components are standalone. Pages are lazy-loaded from `app.routes.ts`.
- Anything shared by more than one page goes in `components/` or `core/`, not in a page folder.

## Code conventions

- The designs in `design/` win over taste: match their layout, copy, colour, type and animation.
- Colours and fonts come from the CSS variables in `src/styles.css`. Do not hard-code
  hex values in components unless the design does (for example fixed terminal colours).
- Dark mode is a `dark` class on `<html>`. In component CSS write `:host-context(.dark) .x`, never
  `.dark .x`, because Angular's style scoping stops the latter from matching.
- Honour `prefers-reduced-motion` for every animation.
- Breakpoints: 1024, 860 and 640 px. Check pages at 1440, 834 and 390 px wide.
- Placeholders such as the GitHub and installer URLs live in `core/site.config.ts`.
- Run `npm run build` and `npm test` before opening a PR.
