# GitLab CI/CD guidance for QualityGuard

Verify keyword names and variable behavior against current GitLab docs before reporting.

## Where the code lives
- Pipeline: `.gitlab-ci.yml` at repo root; child pipelines in `*.gitlab-ci.yml` or `.gitlab/ci/`.
- Shared templates: `include:` entries (`local`, `project`, `remote`, `template`).
- Scripts called by jobs: `scripts/`, `Makefile`, `fastlane/`.
- Runner config is usually outside the repo; `config.toml` in runner docs is out of scope.

## Triggers and untrusted input
- Merge request pipelines (`rules: if: $CI_PIPELINE_SOURCE == "merge_request_event"`) run MR code; jobs that use protected variables must be restricted to protected branches or tags.
- Protected variables are exposed only to protected refs. Protected variables used in MR pipelines from forks are a finding.
- Interpolating `$CI_MERGE_REQUEST_TITLE`, `$CI_COMMIT_MESSAGE` or branch names into shell without quoting is a command injection finding.
- `trigger:` jobs and downstream pipelines inherit variables; check they do not forward secrets needlessly.

## Secrets and variables
- Store secrets in CI/CD variables with `masked` and `protected` flags, or an external secret manager via `secrets:` keyword (Vault, GCP, Azure). Hardcoded tokens in YAML are findings.
- Masking does not hide values that are encoded or split; avoid echoing secrets.
- `variables:` at the top of `.gitlab-ci.yml` should contain no credentials.
- `CI_JOB_TOKEN` scope: use the minimal allowlist of projects it can access; cross-project access is a finding when unrestricted.

## Supply chain
- Pin images by digest or at least a specific version tag; `image: latest` is a finding.
- `include: remote:` and `include: project:` need a pinned `ref:` or a checksum-equivalent control; unpinned remote includes are a finding.
- Use lockfiles and `npm ci`, `bundle install --frozen`, `pip install` with pinned requirements.
- Dependency scanning and SAST templates (`Security/*.gitlab-ci.yml`) are valid controls when included.

## Deploy controls
- Production deploy jobs: `environment:` with `deployment_tier: production`, `when: manual` or protected branch rules, and approvals configured in project settings.
- `rules:` for deploy jobs must restrict to protected branches or tags; deploy on every branch is a finding.
- Use `resource_group` to serialize deploys.

## Reliability and cost
- Set `timeout:` on jobs and `interruptible: true` only on safe, idempotent jobs.
- `needs:` for DAG pipelines; `cache:` keys include lockfile hashes; caches from MR pipelines must not be trusted for production.
- `artifacts:` with `expire_in`; do not upload secrets or `.env` files.
- `retry:` with `when:` limited to infrastructure failures, not test failures.

## Services and containers
- `services:` (databases in CI) with fixed versions and default credentials limited to the job.
- `docker:dind` requires `privileged: true` on the runner; flag it and prefer Kaniko or BuildKit rootless when available.

## Logging
- Job logs are visible to project members; do not print secrets or tokens. Use `set +x` or avoid `set -x` around secret usage.

## Common false positives
- `rules:` restrictions implemented through `workflow:rules` at the top level.
- Test-only variables in `variables:` with fake values.
- Templates under `.gitlab/` that are not included in a production pipeline.

## Verify against current docs
- `secrets:` keyword support in the instance's version.
- Protected-variable behavior for merge request pipelines on forks.
