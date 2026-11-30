# CI/CD

## What this repository's own CI does

`.github/workflows/ci.yml` runs on pushes to `main` and on pull requests, with `contents: read` permission and Node 22:

| Job | Steps |
| --- | --- |
| `verify` | `npm ci`, `npm run build`, `npm test`, `npm run validate`, `node scripts/release-check.mjs`, `skills build` followed by `git diff --exit-code -- skills` (generated references must be committed), `npm audit --omit=dev --audit-level=high` |
| `clean-install` | On ubuntu and macOS: `bash scripts/verify-clean-install.sh` |
| `self-audit` | After `verify`: builds and runs `audit .` with `--format sarif --out` into the runner temp directory. The SARIF is produced but not uploaded anywhere |

`scripts/release-check.mjs` fails when: package versions differ from `VERSION`; `CHANGELOG.md` has no `## <version>` entry; a required top-level file (README, LICENSE, SECURITY, CONTRIBUTING, AGENTS, CLAUDE, ROADMAP) is missing or empty; a skill lacks generated `audit-protocol.md` or `finding-format.md`; or a `.ts` or `.mjs` file under `packages`, `apps` or `scripts` contains TODO, FIXME, XXX or an ordinary comment (only `///` doc comments are allowed).

`scripts/verify-clean-install.sh` copies the repository without `node_modules`, `dist` and `.git` into a temp directory, runs `npm ci` and the build, validates rules and skills, audits a copy of `fixtures/apps/flutter-notes-flawed`, asserts the report file exists and that the audited tree is byte-identical afterwards, then installs and uninstalls each of the `claude-code`, `codex`, `cursor` and `github-copilot` integrations and asserts the tree is restored.

## Auditing your project in CI

QualityGuard is not published as a package; check out or vendor this repository and build it, then run the CLI against your workspace. The workflow below is an example, not a file in this repository.

```yaml
name: quality
on:
  pull_request:
permissions:
  contents: read
  security-events: write
jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with: { fetch-depth: 0 }
      - uses: actions/checkout@v4
        with: { repository: your-org/qualityguard, path: .qg }
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      - run: cd .qg && npm ci && npm run build
      - run: |
          node .qg/apps/cli/dist/src/main.js audit . \
            --pr --base origin/${{ github.base_ref }} \
            --reports-dir "$RUNNER_TEMP/qg" --format sarif --out "$RUNNER_TEMP/qg-out" \
            --fail-on-findings
      - if: always()
        uses: github/codeql-action/upload-sarif@v3
        with: { sarif_file: ${{ runner.temp }}/qg-out/qualityguard-report.sarif }
```

Notes:

- `--pr` is incremental depth plus the test-integrity check. Incremental depth lists files with `git diff --name-only <base>` and untracked files, so the checkout needs history for the base ref (`fetch-depth: 0` and a base ref that exists locally, here `origin/<base branch>`). Without git, the audit widens to the full file set with a warning on stderr.
- Pass `--base` for `--pr`; the default `HEAD` compares against the current commit, which yields no changes in a clean checkout.
- Keep `--reports-dir` outside the workspace. The default `.qualityguard/reports` is relative to the current directory and inside the project; discovery skips `.qualityguard` but you probably do not want it committed. History and the cache live there, so a CI run without a persisted directory has no memory of earlier audits; persist it with a cache step if you want new, resolved and regression tracking across runs.
- `--fail-on-findings` exits 1 when any FAIL finding without a config exception remains. Pending states (NEEDS_AI_REVIEW and others) do not fail the job: a deterministic CI run only exercises the validators, so a green job means "no static violations found", not "verified". Say so in the job name or summary.
- SARIF contains the findings. Use the upload action of your code-scanning provider; the upload step above is an example and depends on your hosting.
- The HTML bundle (`<reports-dir>/<audit-id>/index.html` and the JSON, Markdown and remediation files) can be uploaded as a build artifact for reviewers.
- Run `config validate <file>` as a separate step if you use a config; audit-time config problems are only recorded in the report. Pass the file with `--config`.
- The integrity check needs a diff. Supply `--justifications <file>` for intentional test changes, otherwise they fail the run as unjustified TQA-INT findings.
- Add `--full` for release or nightly jobs; keep the default for pull requests.
- Runtime checks (`runtime ...`) need `--allow-execute`, a running app on localhost and, for the web, Playwright installed by your pipeline. Write the results with `--out` and merge them with `audit --runtime-results`.

## Release gate

For a release job use `--depth release` (all rules, integrity check, test inventory). Then read the overall status in the report: only "No actionable issues" is a clean result; "Insufficient verification" means rules remain unverified. Store-policy sections need human-reviewed sources (`policies status`) before they can support a readiness claim.
