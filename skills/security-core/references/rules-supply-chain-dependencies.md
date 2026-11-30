# supply-chain-dependencies: rule instructions

Generated from the rule registry. Do not edit by hand.

## SUP-DEP-001 Lockfiles committed and used in CI
medium | conditional | fix risk moderate | autofix none | requires: none
Intent: Without lockfiles, builds resolve different versions and invite substitution.
Checks:
  - Check lockfile presence and frozen installs in CI
Mode: ai-assisted. Look in: Lockfiles: package-lock.json, yarn.lock, pnpm-lock.yaml, Podfile.lock, Gemfile.lock, poetry.lock, Pipfile.lock, pubspec.lock, gradle lockfiles, go.sum, Cargo.lock, composer.lock | Ignore rules: .gitignore entries that exclude a lockfile | CI install commands: npm ci, yarn --frozen-lockfile, pnpm install --frozen-lockfile, pip install -r with hashes, bundle install --frozen, flutter pub get with lock, go mod download
FAIL when:
  - package.json present with no lockfile tracked
  - CI runs npm install (not npm ci) with lockfile present
  - Lockfile listed in .gitignore
PASS/ACCEPT when:
  - Lockfile tracked at the repo or workspace root
  - CI uses a frozen install command
  - Applications commit lockfile; libraries that intentionally omit it with documented reason
  - Hash-pinned requirements file in place of a lockfile
Exceptions:
  - Libraries distributing without locks
Full procedure and acceptance criteria: `qualityguard rules explain SUP-DEP-001`

## SUP-DEP-002 Known vulnerable dependencies are scanned
low | recommendation | fix risk moderate | autofix none | requires: none | confirm: Organization-level dependency scanning is configured outside this repo
Intent: Known CVEs in dependencies are a top breach path.
Checks:
  - Check scanning in CI and triage of findings
Mode: ai-assisted. Look in: CI workflows: .github/workflows, .gitlab-ci.yml, bitrise.yml, codemagic.yaml with audit steps: npm audit, pip-audit, safety, bundler-audit, cargo audit, govulncheck, osv-scanner, snyk, dependabot, Renovate, Trivy | Dependabot config (.github/dependabot.yml) and security alert settings referenced in docs | Triage records: SECURITY.md, allowlist or ignore files such as .snyk, .osv-scanner.toml, audit-ci config, .trivyignore
FAIL when:
  - No vulnerability scanner step or alert configuration for any package manager
  - Scanner step set to continue-on-error with no triage
  - Suppressions with no reason or expiry
PASS/ACCEPT when:
  - Scanner runs on pull requests and on a schedule
  - Findings above threshold block merges or open tracked issues
  - Dependabot security updates enabled on the repository
  - Org-level scanner covering this repo, documented in the repo
Exceptions:
  - Transitive issues with no fix and documented
Full procedure and acceptance criteria: `qualityguard rules explain SUP-DEP-002`

## SUP-DEP-003 Dependencies pinned and updates reviewed
low | recommendation | fix risk low | autofix none | requires: none
Intent: Floating ranges and blind updates widen risk.
Checks:
  - Check version ranges and automated update PR review
Mode: ai-assisted. Look in: Manifest version ranges: package.json caret and tilde ranges, * or latest, pyproject and requirements without pins, pubspec ^ ranges, Gemfile without pessimistic operator, go.mod, Cargo.toml | Automated update config: dependabot.yml, renovate.json, auto-merge rules | Lockfile pins for the resolved versions
FAIL when:
  - Runtime dependency with version set to latest or *
  - Auto-merge enabled for major version updates
  - No lockfile to pin resolved versions
PASS/ACCEPT when:
  - Ranges bounded and resolved versions locked
  - Update PRs run CI and are reviewed
  - Caret or tilde range pinned by a committed lockfile
  - Exact pins for critical build tools with documented reason
Exceptions:
  - Dev tools
Full procedure and acceptance criteria: `qualityguard rules explain SUP-DEP-003`

## SUP-DEP-004 Dependency names verified against typosquatting and confusion
medium | recommendation | fix risk moderate | autofix none | requires: none
Intent: Look-alike and internal-name packages deliver malware.
Checks:
  - Check scopes, registry config, and unfamiliar packages
Mode: ai-assisted. Look in: Registry configuration: .npmrc registry and scope settings, pip.conf or pip index-url and extra-index-url, .yarnrc.yml, Gemfile source blocks, Maven settings.xml repositories, go env GOPRIVATE, pubspec hosted URLs | Dependency names in manifests with company-internal prefixes or scopes (@company/, internal-*) | Recently added or unfamiliar packages in manifest diffs with low download counts or no repository link
FAIL when:
  - Internal package name without a scope or registry pin, so the public registry can serve it
  - Dependency name one character away from a popular package with no justification
  - Extra-index-url used for pip with a public index that can override private packages
PASS/ACCEPT when:
  - Private scopes pinned to the private registry
  - Each new dependency name matches the documented or intended package
  - Scoped packages resolved only from the private registry
  - Well-known package with exact name confirmed in the vendor docs
Exceptions:
  - Established vendors
Full procedure and acceptance criteria: `qualityguard rules explain SUP-DEP-004`

## SUP-DEP-005 Install scripts reviewed
low | recommendation | fix risk moderate | autofix none | requires: none
Intent: Lifecycle scripts execute arbitrary code at install.
Checks:
  - Check use of ignore-scripts and allowlists
Mode: ai-assisted. Look in: npm config: .npmrc ignore-scripts, package.json scripts preinstall, install, postinstall, prepare | Yarn and pnpm config: onlyBuiltDependencies, trustedDependencies, enableScripts settings | Allowlist and audit records: install script review notes, lockfile entries with hasInstallScript
FAIL when:
  - No ignore-scripts and no allowlist in CI install
  - postinstall script that downloads and executes remote content without pinned checksum
PASS/ACCEPT when:
  - Install scripts disabled or allowlisted
  - Project scripts do not fetch unpinned remote code
  - ignore-scripts enabled with an explicit allowlist of built dependencies
  - Install scripts reviewed and listed in the repo
Exceptions:
  - Needed native builds
Full procedure and acceptance criteria: `qualityguard rules explain SUP-DEP-005`

## SUP-DEP-006 Unmaintained or abandoned dependencies flagged
low | recommendation | fix risk low | autofix none | requires: none
Intent: Abandoned libraries accumulate unpatched flaws.
Checks:
  - Check last release and archived status of critical dependencies
Mode: manual. Look in: Critical dependency list from manifests and lockfiles, limited to runtime and security-relevant packages | Registry metadata pages for each package (last release date, deprecation flag, archived repository status) | Deprecation notices in the manifest or the lockfile resolution output
FAIL when:
  - Critical dependency marked deprecated in the registry
  - Source repository archived and no maintained fork in use
PASS/ACCEPT when:
  - Critical dependencies released or patched within the review window
  - Abandoned packages have a documented replacement
  - Stable library with infrequent but recent security maintenance
  - Maintained fork used in place of an abandoned upstream
Human evidence needed: Registry page or npm/pub/PyPI metadata for each flagged package showing last release date and deprecation status, with the date checked and the replacement decision.
Exceptions:
  - Stable tiny libraries
Full procedure and acceptance criteria: `qualityguard rules explain SUP-DEP-006`

## SUP-DEP-007 GitHub Actions and CI steps pinned
medium | recommendation | fix risk moderate | autofix none | requires: ciPipeline | confirm: Organization policy on action pinning is known
Intent: Mutable action tags can be hijacked.
Checks:
  - Check pinning by commit SHA and permissions
Mode: ai-assisted. Look in: .github/workflows/*.yml uses: lines referencing actions | Action references with tags such as @v4 or @main versus full 40-character commit SHAs | Workflow permissions blocks, GITHUB_TOKEN permissions, and pull_request_target usage
FAIL when:
  - uses: third-party/action@main
  - No permissions block and default write token on a workflow that runs on pull requests
  - pull_request_target checking out PR head and running scripts
PASS/ACCEPT when:
  - Third-party actions pinned to a commit SHA
  - Workflows declare least-privilege permissions
  - Actions pinned by full commit SHA with a version comment
  - First-party actions from the same organization pinned by tag if the org policy allows it
Exceptions:
  - First-party actions
Full procedure and acceptance criteria: `qualityguard rules explain SUP-DEP-007`

## SUP-DEP-008 Build provenance and artifact signing
low | optional | fix risk low | autofix none | requires: none
Intent: Provenance proves what built an artifact.
Checks:
  - Check attestations or signing
Mode: ai-assisted. Look in: Release workflows: .github/workflows release or publish jobs, Fastlane lanes, codemagic and bitrise deploy steps, npm publish, docker push, goreleaser config | Attestation steps: actions/attest-build-provenance, slsa-github-generator, cosign sign, sigstore, npm provenance flag | Platform signing config: App Store signing, Play App Signing, Apple notarization steps in CI
FAIL when:
  - Container or package published with no signature and no provenance in the release job
PASS/ACCEPT when:
  - Release job attests or signs artifacts
  - Provenance verifiable against the source repository
  - Platform-managed signing such as Play App Signing or Apple code signing
  - Provenance produced by the hosting platform's native build attestation
Exceptions:
  - Internal builds
Full procedure and acceptance criteria: `qualityguard rules explain SUP-DEP-008`

## SUP-DEP-009 SBOM generated for releases
informational | optional | fix risk trivial | autofix none | requires: none
Intent: Inventory speeds incident response.
Checks:
  - Check SBOM generation
Mode: ai-assisted. Look in: SBOM tooling in CI or release config: syft, cyclonedx-npm, cyclonedx-bom, cdxgen, sbom-tool, anchore sbom action, GitHub dependency graph SBOM export | Release workflow steps that attach an SBOM file to a release or container image | Generated SBOM files committed or attached: sbom.json, bom.xml, *.spdx.json
FAIL when:
  - Release job publishes an artifact with no SBOM step anywhere in CI or release config
PASS/ACCEPT when:
  - SBOM generated and attached in each release job
  - SBOM attached to a container image through the registry attestation
  - SBOM generated by the platform's dependency graph export on each release
Exceptions:
  - Small internal tools
Full procedure and acceptance criteria: `qualityguard rules explain SUP-DEP-009`

## SUP-DEP-010 Private package registry credentials scoped
medium | recommendation | fix risk moderate | autofix none | requires: none
Intent: Registry tokens leak publish rights.
Checks:
  - Check token scope and storage
Mode: ai-assisted. Look in: Private registry config: .npmrc with _authToken, pip.conf or .pypirc with passwords, Gemfile credentials, Maven settings.xml servers, .yarnrc.yml npmAuthToken, Cargo config registries token, Docker config auths | CI secret references for registry tokens: NPM_TOKEN, PYPI_TOKEN, GITHUB_PACKAGES token, secret store names | Publish workflows that use a write or admin token where read-only would suffice
FAIL when:
  - _authToken literal in a tracked .npmrc
  - Publish token with write scope used in a pull request workflow
  - Single admin token shared across install and publish
PASS/ACCEPT when:
  - Registry token referenced from environment only
  - Install and publish tokens separated and scoped
  - Environment variable reference such as ${NPM_TOKEN} in .npmrc with the value supplied by CI
  - Read-only install token separate from the publish token
Exceptions:
  - Single user
Full procedure and acceptance criteria: `qualityguard rules explain SUP-DEP-010`
