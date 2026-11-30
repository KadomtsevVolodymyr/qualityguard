# ci-pipeline-quality: rule instructions

Generated from the rule registry. Do not edit by hand.

## CI-GLB-001 GitLab variables protected and masked
high | conditional | fix risk low | autofix none | requires: ciPipeline
Intent: Unprotected variables are available to any branch pipeline, including attacker-controlled ones.
Checks:
  - Check secret variables are masked and limited to protected branches and tags.
Mode: ai-assisted. Look in: .gitlab-ci.yml and included templates; variables: blocks and rules: clauses referencing secrets | Variable settings in repo docs or Terraform gitlab_project_variable resources (protected, masked flags)
FAIL when:
  - Secret variable with no protected or masked flag documented, used by a job that runs on every branch
  - Secret echoed in a script step
PASS/ACCEPT when:
  - Secret variables are masked and protected and used only in protected pipelines
  - Secrets fetched from an external vault by protected jobs only
  - Non-secret configuration values in variables
Exceptions:
  - Non-secret configuration values.
Full procedure and acceptance criteria: `qualityguard rules explain CI-GLB-001`

## CI-GLB-002 GitLab images and includes pinned
medium | conditional | fix risk low | autofix none | requires: ciPipeline
Intent: Unpinned images and remote includes change pipeline behavior silently.
Checks:
  - Check job images use tags or digests and includes reference fixed refs.
Mode: ai-assisted. Look in: image: lines in .gitlab-ci.yml and included files (grep 'image:') | include: blocks with remote:, project:, or ref: fields and component references
FAIL when:
  - image: node:latest or image: node with no tag
  - include: remote URL pointing to a branch such as main
PASS/ACCEPT when:
  - All images are tag- or digest-pinned and remote includes reference fixed refs
  - Image pinned by digest (@sha256)
  - Include pinned to a tag or commit SHA
  - Internal templates under the same team's control with a documented ref
Exceptions:
  - Internal templates under same-team control.
Full procedure and acceptance criteria: `qualityguard rules explain CI-GLB-002`

## CI-GLB-003 GitLab deploy jobs restricted to protected refs
high | conditional | fix risk low | autofix none | requires: ciPipeline
Intent: Deploy credentials must not run for arbitrary branches or merge requests from forks.
Checks:
  - Check deploy jobs use rules limiting them to protected branches or tags.
Mode: ai-assisted. Look in: Deploy jobs in .gitlab-ci.yml: jobs with stage: deploy, environment: blocks, scripts running deploy, kubectl, terraform apply, cloud CLIs | rules: and only:/except: clauses on those jobs referencing CI_COMMIT_BRANCH, CI_COMMIT_TAG, CI_PIPELINE_SOURCE, CI_MERGE_REQUEST_*
FAIL when:
  - Deploy job with no rules and no only: restriction
  - Deploy job triggered by merge_request_event with production credentials
PASS/ACCEPT when:
  - Deploy jobs run only for protected branches or tags and never in merge request pipelines
  - rules: with $CI_COMMIT_REF_PROTECTED == "true" on deploy jobs
  - Deploy job on protected tags only
  - Protected environment that blocks the job for unprotected refs
Exceptions:
  - Review apps with separate scoped credentials.
Full procedure and acceptance criteria: `qualityguard rules explain CI-GLB-003`

## CI-PIP-001 Tests and checks run before merge
low | recommendation | fix risk low | autofix none | requires: ciPipeline
Intent: Merging unverified changes shifts failures to production.
Checks:
  - Check pull requests trigger build, test and lint jobs and branch protection requires them.
Mode: ai-assisted. Look in: CI workflow files (.github/workflows, .gitlab-ci.yml, Jenkinsfile, azure-pipelines.yml, bitrise.yml, codemagic.yaml) with triggers on pull_request, merge_request_event or pull request events | Test, lint and build commands in those files (npm test, flutter test, pytest, go test, dart analyze, flutter analyze, xcodebuild test)
FAIL when:
  - Test job runs only on push to main, so PRs can merge without tests
  - PR pipeline exists but no required status check is configured for the branch
PASS/ACCEPT when:
  - PR pipelines run build, test and lint and branch protection requires them
  - Required status checks configured in branch protection
  - Merge queue that runs the checks before merge
  - External required status system (documented)
Human evidence needed: Branch protection or ruleset screenshot or export showing the CI checks marked as required for the default branch.
Exceptions:
  - Documentation-only repositories.
Full procedure and acceptance criteria: `qualityguard rules explain CI-PIP-001`

## CI-PIP-002 Frozen lockfile installs
medium | conditional | fix risk low | autofix none | requires: ciPipeline
Intent: Resolving dependencies afresh in CI makes builds differ from developer machines and admits unreviewed updates.
Checks:
  - Check CI uses lockfile-respecting install commands such as npm ci or frozen flags.
Mode: ai-assisted. Look in: Lockfiles in the repo: package-lock.json, yarn.lock, pnpm-lock.yaml, pubspec.lock, Podfile.lock, Gemfile.lock, poetry.lock, uv.lock, go.sum, Cargo.lock, gradle.lockfile | Install commands in CI: npm install, npm ci, yarn install, pnpm install, flutter pub get, bundle install, pip install -r, poetry install, go mod download, cargo build
FAIL when:
  - npm install in CI with package-lock.json present
  - pip install -r requirements.txt with no pinned versions while poetry.lock exists and is ignored
PASS/ACCEPT when:
  - CI installs with the lockfile-respecting command and fails on mismatch
  - npm ci
  - yarn install --frozen-lockfile
  - pnpm install --frozen-lockfile
  - Lockfile committed and used with a frozen flag
Exceptions:
  - Libraries that intentionally test across dependency ranges.
Full procedure and acceptance criteria: `qualityguard rules explain CI-PIP-002`

## CI-PIP-003 Build once, promote the same artifact
medium | recommendation | fix risk moderate | autofix none | requires: ciPipeline | confirm: Pipeline deploys build outputs (containers, binaries, bundles) to environments
Intent: Rebuilding per environment means production runs code that was never tested.
Checks:
  - Check the artifact or image deployed to production is the digest tested earlier.
Mode: ai-assisted. Look in: Build steps in deploy workflows: docker build, docker push, flutter build, gradle assemble, npm run build, go build, release artifact uploads | Deploy steps that reference artifact identifiers: image tags, digests, artifact names, --image, promote or retag commands
FAIL when:
  - Production job runs docker build again instead of deploying the tested digest
  - Deploy job runs flutter build for release without reusing the tested artifact
PASS/ACCEPT when:
  - Deploy steps reference the digest or checksum produced and tested earlier
  - Image promoted by digest from the tested build
  - Artifact passed between jobs with the same checksum
  - Environment-specific compile flags documented in the repo
Exceptions:
  - Environment-specific compile flags documented.
Full procedure and acceptance criteria: `qualityguard rules explain CI-PIP-003`

## CI-PIP-004 Cache keys derive from lockfiles
low | optional | fix risk low | autofix none | requires: ciPipeline
Intent: Wrong cache keys serve stale dependencies or never hit.
Checks:
  - Check caches key on lockfile hashes and never cache secrets.
Mode: ai-assisted. Look in: cache: and actions/cache blocks in CI files, with key: values | cache paths including secrets files, .env, credentials or token files
FAIL when:
  - Static cache key such as key: deps-v1 that never changes
  - Cache path includes .env or credentials file
PASS/ACCEPT when:
  - Cache keys change with the lockfile and no secrets are cached
  - Cache key with lockfile hash
  - Cache managed by the build tool with its own invalidation (Gradle, Bazel remote cache)
  - Cache of compiled outputs verified by hash
Exceptions:
  - Caches managed by the build tool.
Full procedure and acceptance criteria: `qualityguard rules explain CI-PIP-004`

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

## REL-TAG-001 Immutable release tags and artifacts
medium | recommendation | fix risk low | autofix none | requires: none
Intent: Moving tags or overwritten artifacts break reproducibility.
Checks:
  - Check release tags and published artifacts cannot be force-moved or overwritten.
Mode: ai-assisted. Look in: release workflows: .github/workflows files with tag or release triggers, actions/create-release, softprops/action-gh-release | force operations: git tag -f, git push --force, --force-with-lease on tags, delete and recreate tag steps | publish steps that overwrite versions: registry push with --overwrite, store upload replacing an existing version | docs on tag protection or registry immutability
FAIL when:
  - Release workflow force-moves an existing release tag
  - Publish step overwrites an existing artifact version
PASS/ACCEPT when:
  - Release tags and artifact versions are created once and never reassigned
  - Rolling channel tags such as nightly or canary (per exceptions)
  - Registry that enforces immutable tags
Exceptions:
  - Rolling channel tags like nightly.
Full procedure and acceptance criteria: `qualityguard rules explain REL-TAG-001`
