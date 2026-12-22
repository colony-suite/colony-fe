# Colony website (`colony-fe`)

> Every tool, one home.

Colony is a family of open-source developer tools, each its own project, named after the beaver:
Cache, Kit, Pond, Lodge and more. This repository is Colony's frontend: the home site today, and
later the pages for the shared Colony account. It introduces the tools, shows the build order,
will offer the installer once it exists, and links to the shared Colony account login.

**Status:** pre-release. Cache is being built first. The site's install and docs sections are
marked "Coming soon".

## Related repositories

| Repository | What it holds |
|---|---|
| [colony-fe](https://github.com/colony-suite/colony-fe) (this one) | The Colony website and account pages (Angular) |
| colony-be (planned) | Shared backend: the Colony account (sign up, log in, sessions) used by every tool, plus account management, the tools dashboard, auditing and feedback |
| [cache](https://github.com/colony-suite/cache) | Cache, the productivity tool, with its own frontend and backend |
| [kit](https://github.com/colony-suite/kit) | Kit, version control compatible with Git |
| [.github](https://github.com/colony-suite/.github) | Shared contributing guide, code of conduct, security policy, issue and PR templates |

Each tool keeps its own frontend and backend in its own repository. `colony-be` only holds what
is shared across Colony. Until it exists, the login and signup forms here do nothing.

## Repository layout

| Path | What it holds |
|---|---|
| [`src/`](src/) | The Angular 22 app |
| [`public/`](public/) | Static files copied as-is, including the logos |
| [`design/`](design/) | Design sources: website, login/signup, account dashboard and logos. The source of truth for layout, copy, colour and type |
| `.github/workflows/` | Claude Code GitHub workflows |

## Quick start

```bash
npm install
npm start        # dev server at http://localhost:4200
npm run build    # production build into dist/colony
npm test         # unit tests (Vitest); one file: npx ng test --include src/app/app.spec.ts
```

## Pages

| Route | What |
|---|---|
| `/` | Landing: hero, tool map, build order, install, CTA |
| `/tools`, `/docs` | "Coming soon" |
| `/login`, `/signup` | Pond scene; no backend yet, so the forms do nothing |

## Config

- GitHub and install links: `src/app/core/site.config.ts` (placeholders).
- Tool list and statuses: `src/app/core/tools.ts`.
- Theme: light/dark via CSS variables in `src/styles.css`, class on `<html>`, choice saved in
  `localStorage` (`colony-theme`).
- Logos: `public/logos/` (copied from `design/logos/`).

## Designs

Live canvases (also listed in [`design/README.md`](design/README.md)):

- [Colony website](https://claude.ai/artifact/PTcX6P3aUk1eY6QbNPtPTf): landing, Tools and Docs
- [Colony login and signup](https://claude.ai/artifact/HJxHaqEma127tuySfmJ8Qq): Pond scene
- [Colony account dashboard](https://claude.ai/artifact/UyoWdVvbyJrH8jkrrHBVwQ)

Brand: lodge-lines logo (`design/logos/`), Slate & Clay palette, Fraunces for headings and Inter
for body text.

## Contributing

The workflow and the issue, branch, PR and commit naming shared by every Colony repository are in
the org-wide [CONTRIBUTING.md](https://github.com/colony-suite/.github/blob/main/CONTRIBUTING.md).
Setup, folder structure and code conventions for this repository are in
[`DEVELOPMENT.md`](DEVELOPMENT.md). Guidance for Claude Code is in [`CLAUDE.md`](CLAUDE.md).

## License

Open source. MIT is planned; a `LICENSE` file has not been added yet.
