# Contributing

Thanks for helping make PerfAnalyzer better. This guide covers how to set up the project, how changes flow into production and what a good pull request looks like.

By taking part you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Ways to help

- **Report a bug**: use the [bug report form](https://github.com/eduardomioto/devtools-performance-insights/issues/new?template=bug_report.yml). A profile that reproduces the problem is the most useful thing you can attach. Remove anything private first.
- **Profile not parsed correctly?** Use the [profile parsing form](https://github.com/eduardomioto/devtools-performance-insights/issues/new?template=profile_parsing.yml).
- **Suggest a feature**: use the [feature request form](https://github.com/eduardomioto/devtools-performance-insights/issues/new?template=feature_request.yml).
- **Improve an article**: content lives in [`lib/articles.ts`](lib/articles.ts). Corrections with a source are always welcome.
- **Write code**: look for [`good first issue`](https://github.com/eduardomioto/devtools-performance-insights/labels/good%20first%20issue) and [`help wanted`](https://github.com/eduardomioto/devtools-performance-insights/labels/help%20wanted).

For security problems, do **not** open an issue. Follow [SECURITY.md](SECURITY.md).

## Setup

Requirements: Node.js 20.9 or newer (the version in [`.nvmrc`](.nvmrc) is what CI uses), Yarn 1 and Git.

```bash
# Fork on GitHub, then:
git clone https://github.com/<your-user>/devtools-performance-insights.git
cd devtools-performance-insights
git remote add upstream https://github.com/eduardomioto/devtools-performance-insights.git

corepack enable          # provides the Yarn version pinned in package.json
yarn install
yarn dev                 # http://localhost:3000
```

Use Yarn only. `package-lock.json` is ignored on purpose; do not commit one.

Optional: copy `.env.example` to `.env.local` if you need a different `NEXT_PUBLIC_SITE_URL`.

## Branches

| Branch      | Purpose                                                       |
| ----------- | ------------------------------------------------------------- |
| `feature`   | Integration. **Open pull requests against `feature`.**        |
| `dev`       | Pre-production. Receives `feature` once it is stable.         |
| `main`      | Production. Every push deploys https://www.perfinsights.link. |
| short-lived | Your work, e.g. `fix/waterfall-tooltip`, `feat/inp-analysis`. |

`feature`, `dev` and `main` are permanent. Changes are always promoted in this order: `your branch → feature → dev → main`, never skipping a step. Maintainers handle the promotion to `dev` and `main`. Short-lived branches are deleted after merge.

```bash
git fetch upstream
git switch -c fix/short-description upstream/feature
```

## Making a change

1. Keep the pull request focused on one thing. Small PRs get reviewed faster.
2. Run the checks below before pushing.
3. For UI changes, attach before/after screenshots and check a narrow (mobile) viewport.
4. Update docs when behaviour changes: README, or the "In PerfAnalyzer" section of an article in [`lib/articles.ts`](lib/articles.ts). The [scoring page](<app/(site)/scoring/page.tsx>) renders the rules from [`lib/performance-utils.ts`](lib/performance-utils.ts), so it updates itself. See [docs/performance-rules.md](docs/performance-rules.md) for where each rule lives.
5. Add an entry under `[Unreleased]` in [CHANGELOG.md](CHANGELOG.md) for anything a user would notice.

### Checks

```bash
yarn format:check   # Prettier
yarn lint           # ESLint
yarn type-check     # TypeScript
yarn test           # Jest unit tests for the analysis code in lib/
yarn build          # Production build
```

CI blocks on all five.

The Husky pre-commit hook only checks Prettier on the `.ts`/`.tsx` files you staged, so commits stay fast. The full build, lint and type-check run in CI.

### Tests

Tests live in [`__tests__/`](__tests__) and cover the parts that turn a trace into numbers: parsing, Web Vitals,
request extraction, the score, the findings and the reports. They build small traces with the helpers in
[`__tests__/helpers.ts`](__tests__/helpers.ts); the sample profile in [`lib/sample-data.ts`](lib/sample-data.ts) is
deterministic, so tests can assert on it too. If a real profile is parsed wrong, reduce it to the few events that
matter and add them as a test case (never commit a full profile: it can contain private URLs).

### Commit messages

We use [Conventional Commits](https://www.conventionalcommits.org/):

```
feat(wasm): show streaming vs. non-streaming compilation
fix(waterfall): keep tooltip inside the viewport
docs(articles): add source for the INP thresholds
build(deps): bump recharts
```

Types: `feat`, `fix`, `perf`, `refactor`, `docs`, `style`, `test`, `build`, `ci`, `chore`. Mark breaking changes with `!` (`feat!: …`) and explain them in the body.

## Coding guidelines

- **TypeScript**: no new `any`. Put shared shapes in [`types/`](types).
- **Components**: function components and hooks. Mark client components with `"use client"` only where needed; pages stay server components so metadata and JSON-LD render on the server.
- **Styling**: Tailwind utilities and the design tokens in [`app/globals.css`](app/globals.css) and [`tailwind.config.ts`](tailwind.config.ts). The UI is black with a single amber accent (`signal`); green/yellow/red are reserved for scores and severity. Use the `num` class for numbers (monospaced, tabular).
- **Accessibility**: real buttons and links, visible focus, labels for icon-only controls, one `<h1>` per page.
- **Privacy**: profiles are processed in the browser. Do not add code that sends profile contents anywhere.
- **Dependencies**: add one only when it clearly pays for itself, and explain why in the PR.

## Adding an article

Articles are data, not MDX:

1. Add an entry to `articles` in [`lib/articles.ts`](lib/articles.ts) (`slug`, `title`, `description`, `category`, `lead`, `sections`, `related`, and `thresholds` with a `source` when official limits exist).
2. The article page, its Open Graph image, the sitemap entry and the JSON-LD are generated from that entry.
3. Cite primary sources (web.dev, Chrome docs, MDN, specs) for any threshold or claim.

## Pull request review

- CI must be green.
- At least one maintainer review ([CODEOWNERS](.github/CODEOWNERS)).
- Maintainers squash or merge into `feature`; please keep your branch up to date with `upstream/feature`.

We aim to give a first response to issues and PRs within a week. If something has been quiet for longer, a polite ping on the thread is fine.

## Releases

The project follows [Semantic Versioning](https://semver.org/). When `dev` is promoted to `main`, the `[Unreleased]` section of the changelog becomes a version and a GitHub release is published.

## Recognition

Every contributor is credited in the release notes. Thank you!
