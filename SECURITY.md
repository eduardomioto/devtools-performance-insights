# Security policy

## Supported versions

PerfAnalyzer is a continuously deployed web app. Security fixes go to the `main` branch and to the hosted version at https://www.perfinsights.link. Older commits and forks are not patched.

| Version                        | Supported |
| ------------------------------ | --------- |
| `main` / www.perfinsights.link | ✅        |
| Anything older                 | ❌        |

## Reporting a vulnerability

**Please do not report vulnerabilities in public issues, discussions or pull requests.**

Report privately through GitHub:

1. Go to the [Security tab](https://github.com/eduardomioto/devtools-performance-insights/security).
2. Click **Report a vulnerability** ([direct link](https://github.com/eduardomioto/devtools-performance-insights/security/advisories/new)).

Include:

- what the issue is and where it is (URL, file, component);
- steps to reproduce, or a minimal proof of concept;
- the impact you think it has;
- a suggested fix, if you have one.

If a performance profile is needed to reproduce, strip anything private from it first.

## What to expect

- **Acknowledgement** within 5 business days.
- **Assessment** and a severity rating shortly after, with updates at least every two weeks while we work on it.
- **Fix and disclosure**: we publish a GitHub Security Advisory when the fix is deployed, and credit you unless you prefer otherwise.

Please give us a reasonable chance to fix the issue before disclosing it. We will not take legal action against good-faith research that follows this policy.

## Scope

How the app works matters for what counts as a vulnerability:

- Profiles are parsed **in the browser**. The app has no upload endpoint, no user accounts and no database.
- The site is static pages and generated images served by Vercel.

**In scope**

- Cross-site scripting or HTML injection through a crafted profile, article content or URL.
- A crafted profile that makes the app send its contents anywhere.
- Vulnerable dependencies that are actually reachable in the shipped app.
- Misconfiguration in this repository (GitHub Actions, workflow permissions, secrets exposure).

**Out of scope**

- A huge or malformed profile freezing your own tab (client-side only; report it as a [performance issue](https://github.com/eduardomioto/devtools-performance-insights/issues/new?template=performance_issue.yml) instead).
- Vulnerabilities in dev-only tooling that never reaches the browser, unless you show a realistic attack.
- Missing security headers without a demonstrated impact.
- Reports produced only by automated scanners, without verification.
- Third-party services (Vercel, Google Analytics, GitHub) themselves.

## How we keep dependencies safe

- **Dependabot** alerts and weekly update PRs ([config](.github/dependabot.yml)).
- **CodeQL** static analysis on every pull request and weekly ([workflow](.github/workflows/codeql.yml)).
- **Dependency review** blocks pull requests that add dependencies with known high-severity vulnerabilities ([workflow](.github/workflows/dependency-review.yml)).
- A single lockfile (`yarn.lock`), installed with `--frozen-lockfile` in CI.

More detail in [docs/SECURITY_SCANNING.md](docs/SECURITY_SCANNING.md).
