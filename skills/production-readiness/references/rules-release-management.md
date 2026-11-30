# release-management: rule instructions

Generated from the rule registry. Do not edit by hand.

## REL-VER-001 Version numbers consistent across manifests
medium | conditional | fix risk low | autofix none | requires: none
Intent: Mismatched versions across package, build and store metadata confuse support and rollbacks.
Checks:
  - Compare version fields across manifests, lockfiles, changelog and build config.
Mode: ai-assisted. Look in: version declarations: package.json version, pubspec.yaml version, Cargo.toml version, pyproject.toml version, go or Gradle version constants | native version fields: CFBundleShortVersionString in Info.plist, versionName in build.gradle, version in project.pbxproj | changelog top entry and release tags | build-time version generation from a single source
FAIL when:
  - Package manifest, app build file and changelog declare different versions for the same release
  - Store metadata version differs from the manifest without explanation
PASS/ACCEPT when:
  - All declared versions for the release match, or are generated from one source
  - Version generated from one source at build time
  - Components versioned independently on purpose (per exceptions)
Exceptions:
  - Components versioned independently on purpose.
Full procedure and acceptance criteria: `qualityguard rules explain REL-VER-001`

## REL-VER-002 Version bumped for each shipped release
medium | conditional | fix risk low | autofix none | requires: none
Intent: Reusing a version breaks update detection and store uploads.
Checks:
  - Check the build number or version increases for each release candidate.
Mode: ai-assisted. Look in: build numbers: versionCode in build.gradle, CFBundleVersion in Info.plist, build_number in pubspec.yaml (the +N suffix), buildNumber in Fastlane lanes | CI counters: github.run_number, CI_PIPELINE_IID, build number flags such as --build-number | version bump scripts and release lanes
FAIL when:
  - Build number is hardcoded and unchanged across release candidates
  - The same version code is uploaded to a store twice
PASS/ACCEPT when:
  - Build number increases for every release candidate, from a counter or CI run number
  - Build number derived from a CI run number or commit count
  - Continuous deployment keyed by commit SHA (per exceptions)
Exceptions:
  - Continuous deployment keyed by commit SHA.
Full procedure and acceptance criteria: `qualityguard rules explain REL-VER-002`

## REL-RBK-001 Documented rollback procedure
high | conditional | fix risk moderate | autofix none | requires: none
Intent: Under incident pressure teams need a known quick way back.
Checks:
  - Check the repository or runbook documents how to roll back the application and configuration.
Mode: manual. Look in: runbook and deploy docs: RUNBOOK.md, ROLLBACK.md, docs/runbook, docs/deploy, rollback sections in README | rollback automation: helm rollback, kubectl rollout undo, CI rollback jobs, Fastlane rollback lanes, store rollback or patch procedures | configuration rollback notes in deploy docs
FAIL when:
  - No rollback steps exist in repository docs or the pipeline
  - Rollback steps cover code only and say nothing about configuration or migrations
PASS/ACCEPT when:
  - Runbook gives step-by-step rollback for the app and its configuration, and records at least one rehearsal
  - Platform one-click rollback documented in the runbook
  - Prototype-stage products (per exceptions)
Human evidence needed: Link or paste the rollback procedure (runbook, release notes or deploy tool configuration) used for this service.
Exceptions:
  - Prototype stage products.
Full procedure and acceptance criteria: `qualityguard rules explain REL-RBK-001`

## REL-RBK-002 Previous app version works with new schema
high | conditional | fix risk high | autofix none | requires: schemaMigrations
Intent: Rolling back code is impossible if the new schema breaks the old version.
Checks:
  - Check migrations in a release are compatible with the immediately preceding application version.
Mode: ai-assisted. Look in: migration directories: migrations/, db/migrate, alembic/versions, flyway V*.sql, prisma/migrations, schema.prisma | destructive SQL in migrations: DROP COLUMN, DROP TABLE, RENAME COLUMN, RENAME TO, ALTER COLUMN TYPE | NOT NULL added without DEFAULT in migration files | release tags or commit range used to diff migrations against the previous release
FAIL when:
  - Migration drops or renames a column that the previous app version reads in the same release
  - NOT NULL column is added without default in a single release
PASS/ACCEPT when:
  - Migrations are additive or split across releases so the previous version runs against the migrated schema
  - Additive-only migrations such as new nullable columns or new tables
  - Releases with announced downtime and a tested restore (per exceptions)
Exceptions:
  - Releases with announced downtime and tested restore.
Full procedure and acceptance criteria: `qualityguard rules explain REL-RBK-002`

## REL-CHG-001 Changelog or release notes maintained
low | optional | fix risk low | autofix none | requires: none
Intent: Users and operators need to know what changed.
Checks:
  - Check each release has notes describing changes and migrations.
Mode: ai-assisted. Look in: CHANGELOG.md, CHANGELOG, RELEASE_NOTES.md, release notes directories | release automation: release-please config, semantic-release config, .github/release.yml | store release notes sources: Fastlane release_notes, whatsnew directories | migration notes in changelog or docs
FAIL when:
  - Latest release version has no changelog or notes entry
  - Notes omit migrations or breaking changes for a release that includes them
PASS/ACCEPT when:
  - Each release version has a notes entry or generated notes that list changes and migrations
  - Release notes generated from conventional commits or release tooling
  - Internal continuous deployments with commit history (per exceptions)
Human evidence needed: Release notes for the last production release as published in the store or release page, if they are kept outside the repository.
Exceptions:
  - Internal continuous deployments with commit history.
Full procedure and acceptance criteria: `qualityguard rules explain REL-CHG-001`

## REL-STG-001 Staged rollout for risky releases
medium | recommendation | fix risk moderate | autofix none | requires: none
Intent: Exposing every user at once maximises incident impact.
Checks:
  - Check canary, percentage rollout or feature flag staging is available for risky changes.
Mode: ai-assisted. Look in: rollout settings: rollout percentage, staged rollout fraction, canary, traffic split, weight, blue-green, progressive delivery config | Fastlane or CI settings for Play staged rollout (rollout fraction) and phased release | Kubernetes or deploy strategy config: canary, rollingUpdate settings, analysis templates
FAIL when:
  - Every release goes to 100 percent with no canary, staged or phased option
  - No documented way to halt a rollout in progress
PASS/ACCEPT when:
  - Rollout configuration supports partial traffic or a staged percentage, with a documented halt action
  - Store phased release or Play staged rollout enabled for the release
  - Small user base (per exceptions)
Human evidence needed: Store or platform console setting showing phased or staged release enabled for the last production release.
Exceptions:
  - Small user base.
Full procedure and acceptance criteria: `qualityguard rules explain REL-STG-001`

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

## REL-FLG-001 Kill switch for risky new features
medium | recommendation | fix risk moderate | autofix none | requires: none
Intent: A remote disable path avoids an emergency redeploy.
Checks:
  - Check risky features can be disabled via configuration without a build.
Mode: ai-assisted. Look in: remote config and flag SDKs: LaunchDarkly, Unleash, Firebase Remote Config, Flagsmith, remoteConfig, feature flag clients | kill switch keys: kill_switch, disable_, feature_enabled, config keys read at startup or per request | risky feature code paths: payments, sync, new endpoints, new screens
FAIL when:
  - Risky new feature is always on with no config gate
  - Gate value is compiled into the build, so changing it requires a new build
PASS/ACCEPT when:
  - Risky features check a runtime flag or remote config value that can disable them without a new build
  - Feature reversible by a simple, documented rollback (per exceptions)
  - Mobile code push used for a fast fix of Dart or JavaScript code where the project documents it
Exceptions:
  - Features reversible by simple rollback.
Full procedure and acceptance criteria: `qualityguard rules explain REL-FLG-001`

## REL-SMK-001 Release checklist verifies critical paths
medium | recommendation | fix risk low | autofix none | requires: none
Intent: A short human or automated checklist catches obvious breakage before users do.
Checks:
  - Check a release checklist covers install, login, core flow and migrations.
Mode: manual. Look in: release checklists: RELEASE_CHECKLIST.md, docs/release, PR templates with a release checklist section | automated smoke tests: smoke test files, e2e smoke suites, test tags or names containing smoke | CI jobs named smoke, post-deploy or verify in .github/workflows and pipeline configs
FAIL when:
  - No checklist and no automated smoke step exists before release
  - Checklist omits login or migration steps
PASS/ACCEPT when:
  - Checklist or automated smoke suite covers install, login, core flow and migrations, and runs before release
  - Automated pipeline gates that cover the same steps
  - Documented automated smoke tests that run before promotion
Human evidence needed: Provide the post-deploy smoke or verification step (script, pipeline stage or checklist) used for this service.
Exceptions:
  - Fully automated pipelines covering the same steps.
Full procedure and acceptance criteria: `qualityguard rules explain REL-SMK-001`

## REL-ART-001 Build provenance for release artifacts
low | optional | fix risk moderate | autofix none | requires: none
Intent: Provenance lets consumers verify an artifact came from the expected source and builder.
Checks:
  - Check release builds emit signed provenance or attestations.
Mode: ai-assisted. Look in: provenance tooling: actions/attest-build-provenance, slsa-github-generator, cosign, sigstore, in-toto, attest steps | release workflow files in .github/workflows and release scripts | artifact signing steps and signature files (.sig, .sigstore, .intoto.jsonl) | build metadata embedded in artifacts: commit SHA, build id
FAIL when:
  - Release artifacts are published with no provenance, signature or attestation step
  - Artifact cannot be traced to a commit or build run
PASS/ACCEPT when:
  - Release workflow emits signed provenance or attestations for each artifact, linked to the commit and build
  - Registry-provided attestations for published artifacts
  - Internal artifacts (per exceptions)
Exceptions:
  - Internal artifacts.
Full procedure and acceptance criteria: `qualityguard rules explain REL-ART-001`

## REL-API-001 Minimum supported client version enforced
medium | conditional | fix risk moderate | autofix none | requires: httpServer | confirm: Backend serves native mobile app clients that cannot be force-updated
Intent: Old mobile clients stay in the wild forever and break against evolved APIs.
Checks:
  - Check the backend can detect client version and demand an upgrade or support old contracts.
Mode: ai-assisted. Look in: **/*.{ts,js,py,go,rb,php,java,kt,cs,swift,dart} | client version inputs: X-App-Version, App-Version, client_version, app_version headers or body fields | minimum version config: minVersion, minimumVersion, minClientVersion, min_supported_version | upgrade responses: HTTP 426, upgrade_required, UPGRADE_REQUIRED, force update fields
FAIL when:
  - Old clients receive generic 500 or schema errors because no version check exists
  - No client version header or minimum version config is defined
PASS/ACCEPT when:
  - Backend compares the client version with a configured minimum and returns a clear upgrade-required response
  - Documented backward compatibility window with dates
  - Web-only products (per exceptions)
Exceptions:
  - Web-only products.
Full procedure and acceptance criteria: `qualityguard rules explain REL-API-001`

## TST-SMK-001 Post-deploy smoke test
low | recommendation | fix risk moderate | autofix none | requires: none
Intent: A deployment can succeed technically while the application is broken.
Checks:
  - Check a minimal automated smoke test verifies critical endpoints after each deploy.
Mode: manual. Look in: deploy workflows in .github/workflows and deploy scripts | post-deploy steps: curl health checks, smoke, verify, post-deploy job names | health endpoints: /health, /healthz, /ready, /status routes | rollback steps triggered on failure
FAIL when:
  - Deploy job reports success after rollout with no post-deploy verification
  - Smoke step exists but its failure does not stop or roll back the release
PASS/ACCEPT when:
  - Post-deploy step checks health and a core path, and a failure halts or rolls back the release
  - Synthetic monitoring that runs equivalent checks right after deploy
  - Libraries with no deployment (per exceptions)
Runtime check: Deploy to a staging environment with a deliberately broken endpoint and confirm the workflow fails and the release is halted or rolled back.
Human evidence needed: Provide the post-deploy smoke or verification step (script, pipeline stage or checklist) if one exists outside this repository.
Exceptions:
  - Libraries with no deployment.
Full procedure and acceptance criteria: `qualityguard rules explain TST-SMK-001`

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

## UPD-CFG-001 Cached remote config cannot pin the app to stale endpoints or kill switches
medium | conditional | fix risk moderate | autofix none | requires: none | confirm: App reads runtime configuration such as endpoints, kill switches or feature flags from a remote source
Intent: Remote configuration cached on the device must expire and fall back to bundled defaults, so a server change or emergency switch does not stay ineffective on upgraded devices.
Checks:
  - Find remote config or flag clients (Firebase Remote Config, LaunchDarkly, Statsig, custom JSON) and their fetch and minimum-interval settings
  - Check cached values have a bounded lifetime or refresh on launch, and bundled defaults are used before the first successful fetch
  - Check base URLs or endpoints delivered through config are validated and have a fallback when unreachable
Mode: ai-assisted. Look in: "**/*.{dart,kt,java,swift,ts,tsx,js,json,yaml}" | Identifiers: remoteConfig, fetchAndActivate, minimumFetchInterval, LaunchDarkly, Statsig, baseUrl, API_BASE_URL, kill_switch, min_version
FAIL when:
  - Base URL is read only from cached config with no fallback, so after the backend moves the app shows connection errors until reinstall
  - A kill switch is fetched once and cached indefinitely, so a disabled feature stays available on upgraded devices
PASS/ACCEPT when:
  - Config refreshes with a bounded lifetime, and bundled defaults apply when no successful fetch has happened
  - Defaults in code plus fetch-on-launch with bounded cache
  - Endpoints validated and falling back to a known host
Exceptions:
  - Apps that do not read any remote configuration
Full procedure and acceptance criteria: `qualityguard rules explain UPD-CFG-001`
