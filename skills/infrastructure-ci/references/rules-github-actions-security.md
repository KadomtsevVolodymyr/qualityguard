# github-actions-security: rule instructions

Generated from the rule registry. Do not edit by hand.

## CI-GHA-001 Third-party actions pinned to commit SHA
high | conditional | fix risk low | autofix none | requires: ciPipeline
Intent: Mutable tags let a compromised action update run attacker code with your secrets.
Checks:
  - Check non-first-party actions use full commit SHAs.
Mode: ai-assisted. Look in: .github/workflows/*.yml and *.yaml, composite action.yml files under .github/actions/ | uses: lines in workflow steps (grep 'uses:' in .github/workflows)
FAIL when:
  - uses: actions/checkout@v4 or uses: some/action@main on a third-party action
  - Tag or branch reference for an action not owned by the repository's organization
PASS/ACCEPT when:
  - All third-party uses: references are 40-character SHAs
  - Only local or first-party actions use version tags
  - Local actions referenced as ./path
  - Third-party action pinned to a 40-character commit SHA with the version kept in a trailing comment
  - First-party action referenced by version tag where org policy allows it
Exceptions:
  - First-party actions from the platform owner may use version tags per policy.
Full procedure and acceptance criteria: `qualityguard rules explain CI-GHA-001`

## CI-GHA-002 Minimal GITHUB_TOKEN permissions
high | conditional | fix risk moderate | autofix none | requires: ciPipeline
Intent: Default token scopes may grant write access that jobs never need.
Checks:
  - Check workflows declare permissions with least privilege at workflow or job level.
Mode: ai-assisted. Look in: permissions: blocks at workflow top level and under jobs: in .github/workflows/*.yml | Token use: GITHUB_TOKEN references, gh commands, actions that push tags, create releases, comment on PRs or write packages
FAIL when:
  - No permissions: block in a workflow that does not need write access and the repository default is read-write
  - permissions: write-all
  - Job grants contents: write for a test-only job
PASS/ACCEPT when:
  - Each job declares only the scopes it uses
  - Write scopes appear only on release or deploy jobs
  - Top-level permissions: contents: read with job-level elevation only where needed
  - Explicit permissions: {} with per-job grants
  - Repository or organization default set to read-only, verified in settings and noted in the workflow
Exceptions:
  - Repositories with organisation default read-only tokens.
Full procedure and acceptance criteria: `qualityguard rules explain CI-GHA-002`

## CI-GHA-003 No untrusted code with pull_request_target
critical | conditional | fix risk moderate | autofix none | requires: ciPipeline
Intent: pull_request_target runs with secrets, so checking out fork code there enables theft.
Checks:
  - Check such workflows do not checkout or execute head code from forks.
Mode: ai-assisted. Look in: on: pull_request_target in .github/workflows/*.yml | Checkout and run steps in those workflows: actions/checkout with ref: github.event.pull_request.head.sha or head.ref, run: steps executing npm, make, scripts from the checked-out tree
FAIL when:
  - pull_request_target with actions/checkout using github.event.pull_request.head.sha followed by npm install or npm test
  - pull_request_target job that runs scripts from the PR branch
PASS/ACCEPT when:
  - No pull_request_target workflow executes head code from forks
  - Pull request code runs only under the pull_request trigger without secrets
  - pull_request_target job that only labels or comments and never checks out PR code
  - Workflow with pull_request_target where an environment requires maintainer approval before run
Exceptions:
  - Workflows that only label or comment without running PR code.
Full procedure and acceptance criteria: `qualityguard rules explain CI-GHA-003`

## CI-GHA-004 No script injection from event data
high | conditional | fix risk moderate | autofix none | requires: ciPipeline
Intent: Interpolating titles, branch names or comments into shell steps allows command injection.
Checks:
  - Search run steps for untrusted github.event expressions and check env indirection is used.
Mode: ai-assisted. Look in: ${{ github.event.* }} expressions inside run: blocks, especially github.event.pull_request.title, .body, head_ref, github.head_ref, issue.title, comment.body, review.body, commits messages | env: blocks that map those expressions into variables used by scripts
FAIL when:
  - run: echo "${{ github.event.pull_request.title }}"
  - run: git checkout ${{ github.head_ref }} with the branch name interpolated into the script
PASS/ACCEPT when:
  - Untrusted event data reaches scripts only through environment variables
  - env: NAME: ${{ github.event.issue.title }} then "$NAME" in run
  - Numeric values such as github.run_id or pull_request.number
  - Input validated by a prior step with a strict regex
Exceptions:
  - Values that are numeric IDs.
Full procedure and acceptance criteria: `qualityguard rules explain CI-GHA-004`

## CI-GHA-005 Secrets not exposed to fork or untrusted contexts
low | recommendation | fix risk moderate | autofix none | requires: ciPipeline
Intent: Secrets printed or passed to untrusted jobs leak through logs and artifacts.
Checks:
  - Check secrets are not echoed, written to artifacts, or used in workflows triggered by forks.
Mode: ai-assisted. Look in: ${{ secrets. references in .github/workflows/*.yml, env: blocks mapping secrets | upload-artifact steps, cache steps and echo or printenv commands near secret references, if: conditions that run jobs on pull_request events with secrets
FAIL when:
  - run: echo ${{ secrets.API_KEY }}
  - Secret written to a .env file that is then uploaded with upload-artifact
  - Workflow on pull_request consuming secrets with no environment protection
PASS/ACCEPT when:
  - No secret value appears in logs, caches or artifacts
  - Fork-triggered workflows have no secret access
  - Secrets used only in steps that call an authenticated API without echoing the value
  - Secrets scoped to a protected environment with required reviewers
  - Public non-secret variables (vars context)
Exceptions:
  - Public non-secret variables.
Full procedure and acceptance criteria: `qualityguard rules explain CI-GHA-005`

## CI-GHA-006 OIDC federation instead of long-lived cloud keys
high | recommendation | fix risk moderate | autofix none | requires: ciPipeline | confirm: Workflow deploys to a cloud provider (AWS, GCP, Azure or similar)
Intent: Static cloud keys in CI secrets are long-lived and hard to rotate.
Checks:
  - Check deploy jobs use OIDC role assumption where the provider supports it.
Mode: ai-assisted. Look in: permissions: id-token: write in workflows, aws-actions/configure-aws-credentials with role-to-assume, google-github-actions/auth with workload_identity_provider, azure/login with client-id and tenant-id | Long-lived key references: AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, GOOGLE_CREDENTIALS, service account JSON, AZURE_CREDENTIALS secrets in workflow env
FAIL when:
  - AWS_SECRET_ACCESS_KEY read from GitHub secrets in a deploy job
  - Service account JSON key stored as a repository secret and used for deployment
PASS/ACCEPT when:
  - Deploy jobs assume cloud roles via OIDC and no long-lived keys are stored in repository secrets
  - OIDC role assumption with id-token: write
  - Short-lived credentials minted per run by a secret manager
  - Provider without OIDC support, documented
Exceptions:
  - Providers without OIDC support.
Full procedure and acceptance criteria: `qualityguard rules explain CI-GHA-006`

## CI-GHA-007 Deployment protected by environments and approvals
low | recommendation | fix risk low | autofix none | requires: ciPipeline | confirm: Workflow deploys to a production or other shared environment
Intent: Direct deployment from any branch bypasses review.
Checks:
  - Check production deploys require protected environments, branch rules and optional reviewers.
Mode: ai-assisted. Look in: environment: keys in deploy jobs, on: push branches filters, on: workflow_dispatch and release triggers that run deploy steps | Branch protection evidence in repo docs or settings-as-code (rulesets, CODEOWNERS)
FAIL when:
  - Production deploy job on push to any branch with no environment
  - Deploy runs on push to main with no reviewer gate and no branch rule
PASS/ACCEPT when:
  - Production deploys reference a protected environment or run only from protected branches or tags
  - Deploy job with environment: production and required reviewers configured
  - Deploy triggered only by tags or releases on protected branches
  - Deployment tool enforcing approvals outside the workflow
Human evidence needed: Repository Settings > Environments entry for production showing required reviewers and deployment branch rules, or the equivalent ruleset export.
Exceptions:
  - Preview environments.
Full procedure and acceptance criteria: `qualityguard rules explain CI-GHA-007`

## CI-GHA-008 Job timeouts and concurrency control
low | recommendation | fix risk trivial | autofix conditional | requires: ciPipeline
Intent: Hung jobs burn minutes and parallel deploys can race.
Checks:
  - Check jobs set timeout-minutes and deploy workflows use concurrency groups.
Mode: ai-assisted. Look in: timeout-minutes: keys on jobs in .github/workflows/*.yml | concurrency: blocks at workflow or job level, especially on deploy workflows (group and cancel-in-progress)
FAIL when:
  - Job without timeout-minutes on a workflow with external network steps
  - Deploy workflow with no concurrency block
PASS/ACCEPT when:
  - Every job has a timeout and deploy workflows serialize with a concurrency group
  - timeout-minutes set on each job
  - Concurrency group keyed by environment or branch on deploy workflows
  - Long builds with documented, higher timeout
Exceptions:
  - Long legitimate builds with documented timeout.
Full procedure and acceptance criteria: `qualityguard rules explain CI-GHA-008`

## CI-PIP-005 Secret scanning in the pipeline
low | recommendation | fix risk low | autofix none | requires: ciPipeline
Intent: Committed credentials are often found only after abuse.
Checks:
  - Check a secret scanner runs on pull requests or push protection is enabled.
Mode: ai-assisted. Look in: Secret scanner steps in CI: gitleaks, trufflehog, detect-secrets, git-secrets, GitHub secret scanning workflow steps, ggshield, Semgrep secrets rules | Config files: .gitleaks.toml, .trufflehog, .secrets.baseline, .pre-commit-config.yaml with secret hooks, allowlist files
FAIL when:
  - No secret scanning step in any CI file and no push protection evidence
  - Scanner runs but its failure is non-blocking (continue-on-error: true)
PASS/ACCEPT when:
  - Secret scanning runs in CI on pull requests and fails the check on new findings
  - Secret scanner in CI on pull requests
  - Platform push protection enabled for the repository (manual evidence)
  - Pre-commit secret hook only, when CI also enforces it on push
Human evidence needed: Repository security settings showing secret scanning and push protection enabled, if not visible in CI files.
Exceptions:
  - Repositories with platform push protection enabled.
Full procedure and acceptance criteria: `qualityguard rules explain CI-PIP-005`
