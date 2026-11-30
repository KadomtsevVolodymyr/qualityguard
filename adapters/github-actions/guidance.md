# GitHub Actions guidance for QualityGuard

Verify action names, context variables and permission scopes against current GitHub docs before reporting.

## Where the code lives
- Workflows: `.github/workflows/*.yml`. Reusable workflows use `on: workflow_call`.
- Composite and JavaScript actions: `.github/actions/*/action.yml`.
- Dependabot and CODEOWNERS: `.github/dependabot.yml`, `.github/CODEOWNERS`.
- Deploy scripts called from workflows: `scripts/`, `Makefile`, `fastlane/`.

## Token permissions
- Declare `permissions:` at workflow top level with the minimum needed (`contents: read`), overridden per job. Missing top-level `permissions` leaves the default token at the repository's configured scope, which may be write.
- `permissions: write-all` is a finding.
- `id-token: write` only for OIDC cloud auth on jobs that need it.

## Triggers and untrusted input
- `pull_request_target` checks out and runs code with base-repo secrets. Checking out `github.event.pull_request.head.sha` or running PR code under it is a critical finding.
- `workflow_run` consuming artifacts from untrusted runs needs the same care.
- Script injection: `${{ github.event.issue.title }}`, `github.head_ref`, PR bodies or branch names interpolated into `run:` are injection findings. Pass them via `env:` and reference `$VAR`.
- `issue_comment` and `pull_request_review` triggers run in the base context; treat their inputs as untrusted.

## Supply chain
- Pin third-party actions to full commit SHAs (`uses: owner/repo@<40-hex>`). Floating tags (`@v4`) for first-party `actions/*` are common and acceptable under documented policy; for third-party actions they are a finding.
- Pin container images used by `container:` or `services:` by digest where possible.
- Dependency install with lockfiles: `npm ci`, `pip install --require-hashes` or locked versions, `bundle install --frozen`.
- Avoid `curl | sh` in run steps without checksum verification.
- Review `actions/cache` keys: cache poisoning from PR runs is possible; do not cache secrets.

## Secrets
- Secrets via `${{ secrets.NAME }}` only in `env:` or `with:` inputs of trusted steps; never echoed. `set -x` with secrets in scope leaks them.
- Environment protection rules (`environment:` with required reviewers) guard production deploy jobs. Production deploy jobs without an `environment:` are a finding.
- Long-lived cloud keys in secrets should be replaced with OIDC federation where the provider supports it.
- Secret scanning is not a substitute; avoid printing `env`.

## Build and test
- Set `timeout-minutes` on jobs to bound runaway cost.
- Use `concurrency:` groups for deploy workflows to avoid parallel deploys; `cancel-in-progress` on deploys is a finding for production.
- Matrix builds: `fail-fast` choice is a cost tradeoff, not security.
- Artifacts: `retention-days` set for sensitive build outputs; do not upload `.env` or keys.

## Deploy and release
- Release tags and deploy approvals: `on: push: tags` for releases with protected tags; manual `workflow_dispatch` with `inputs` validated in the job.
- Signed artifacts and provenance (`actions/attest-build-provenance`, `slsa-github-generator`) are valid supply-chain controls.

## Logging
- GitHub masks registered secrets in logs; masking is best-effort for transformed values (base64, substrings). Do not rely on it.

## Common false positives
- `pull_request` (not `_target`) for untrusted PR builds without secrets.
- `${{ github.sha }}` and `${{ matrix.* }}` interpolations are trusted values.
- Read-only workflows with `contents: read` and no secrets.
- Example workflows in `docs/` that are not in `.github/workflows`.

## Verify against current docs
- Default `GITHUB_TOKEN` permission setting for the organization.
- Current action versions and SHA pinning recommendations.
