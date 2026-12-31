# Security scanning

What runs automatically on this repository, and how to run the same checks locally. For reporting a vulnerability, see [SECURITY.md](../SECURITY.md).

## Automated

| Check              | When                                               | Blocks merges                      | Where                                                                                   |
| ------------------ | -------------------------------------------------- | ---------------------------------- | --------------------------------------------------------------------------------------- |
| Dependabot alerts  | Continuously                                       | No                                 | Security → Dependabot                                                                   |
| Dependabot updates | Weekly (Monday)                                    | No, opens PRs against `feature`    | [`.github/dependabot.yml`](../.github/dependabot.yml)                                   |
| CodeQL             | Every PR, pushes to `feature`/`dev`/`main`, weekly | Yes, on new high-severity alerts\* | [`.github/workflows/codeql.yml`](../.github/workflows/codeql.yml)                       |
| Dependency review  | Every PR                                           | Yes, on high/critical additions    | [`.github/workflows/dependency-review.yml`](../.github/workflows/dependency-review.yml) |
| Frozen lockfile    | Every CI run                                       | Yes                                | [`.github/workflows/ci.yml`](../.github/workflows/ci.yml)                               |

\* Once CodeQL is set as a required check in the branch protection rules.

Workflows run with read-only `GITHUB_TOKEN` permissions by default and request extra scopes per job only when needed.

## Locally

```bash
yarn audit --groups dependencies   # production dependencies only
yarn audit                         # everything, including dev tooling
```

Snyk is optional. The repository keeps its configuration in [`.snyk`](../.snyk) and [`.github/snyk-policy.json`](../.github/snyk-policy.json); with the [Snyk CLI](https://docs.snyk.io/snyk-cli) installed and authenticated you can run `snyk test`.

## Triage rules

- **Reachable in the browser bundle** (anything under `dependencies` that ships to the client): fix in the next release, immediately for critical/high.
- **Build or dev tooling only** (`devDependencies`, test runners, linters): fix when an update is available within the current major; otherwise document why it is not exploitable here.
- **Ignoring an advisory** needs a written reason and an expiry date in `.snyk`, or a dismissal comment in the Dependabot alert.

## Contributor checklist

- No secrets, tokens or private profiles in commits. `.env*` files are git-ignored.
- New dependencies are justified in the PR description.
- Do not add code that sends profile contents off the device.
