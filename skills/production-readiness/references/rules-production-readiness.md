# production-readiness: rule instructions

Generated from the rule registry. Do not edit by hand.

## PRD-DBG-001 Debug flags disabled in production builds
high | conditional | fix risk low | autofix none | requires: none
Intent: Debug mode exposes internals and relaxes safeguards.
Checks:
  - Check DEBUG, development mode and verbose error settings default to off in production configuration.
Mode: ai-assisted. Look in: **/*.{ts,js,mjs,py,rb,php,java,kt,go,cs,dart,swift,yaml,yml,json,env,toml,gradle,xcconfig} | debug flags: DEBUG, debug: true, app.debug, FLASK_DEBUG, Django DEBUG setting, isDebug, kDebugMode, BuildConfig.DEBUG | NODE_ENV and environment defaults in production config | verbose error settings and stack trace rendering in error handlers
FAIL when:
  - Debug defaults to true or is unset in production configuration
  - Production error responses include stack traces or the framework debug page
PASS/ACCEPT when:
  - Production configuration sets debug off, and error responses omit internal details
  - Build tool strips debug-only code in release builds (kDebugMode, BuildConfig.DEBUG)
  - Diagnostic flag gated by authentication (per exceptions)
Runtime check: Start the production configuration, request a route that throws, and confirm the response has no stack trace and no debug page is served.
Exceptions:
  - Intentional diagnostic flag gated by authentication.
Full procedure and acceptance criteria: `qualityguard rules explain PRD-DBG-001`

## PRD-DBG-002 Diagnostic endpoints not publicly exposed
critical | conditional | fix risk moderate | autofix none | requires: httpServer
Intent: Profilers, actuators and admin consoles reachable on the public interface expose memory and config.
Checks:
  - Search for pprof, actuator, metrics and admin routes and check they are authenticated or on an internal port.
Mode: ai-assisted. Look in: **/*.{ts,js,py,go,rb,php,java,kt,cs} | diagnostic routes: /debug/pprof, pprof, /actuator, /metrics, /admin, /__debug__, /_profiler, /swagger, /graphql playground, Werkzeug debugger | server bind and port config: listen addresses, management port settings | ingress, load balancer or gateway route rules that expose paths
FAIL when:
  - pprof, actuator or admin route is registered on the public port without authentication
  - Interactive debug console or profiler UI is enabled in the production configuration
PASS/ACCEPT when:
  - Diagnostic routes require authentication or are served only on an internal port
  - Public health endpoint that returns only a status value
  - Diagnostic routes blocked by network policy or an internal-only ingress
Runtime check: From outside the internal network, request each diagnostic path (for example /debug/pprof/, /actuator/env, /admin) and confirm a 401, 403 or 404 response without data.
Exceptions:
  - Public health endpoint returning only status.
Full procedure and acceptance criteria: `qualityguard rules explain PRD-DBG-002`

## PRD-ENV-001 Environment-specific configuration separated from code
medium | conditional | fix risk low | autofix none | requires: none
Intent: Hardcoded environment values cause wrong-environment deploys.
Checks:
  - Check URLs, credentials and feature settings come from environment configuration, not code branches.
Mode: ai-assisted. Look in: **/*.{ts,js,py,go,rb,php,java,kt,cs,dart,swift} | environment reads: process.env, os.environ, getenv, BuildConfig, String.fromEnvironment, dotenv, config loaders | environment switches in code: env === 'production', NODE_ENV checks, flavor checks | hardcoded hosts and URLs: https:// literals, localhost, api. subdomains, keys inside source
FAIL when:
  - Production host or key is hardcoded in source
  - Code picks endpoints or keys by branching on the environment name
PASS/ACCEPT when:
  - Endpoints and credentials are read from per-environment configuration, and the same artifact runs in each environment with different config
  - Build-time flavors or build configurations in mobile projects
  - Compile-time constants identical across environments
  - Environment variable or build define read with a non-secret default host used only as a fallback
Exceptions:
  - Compile-time constants identical across environments.
Full procedure and acceptance criteria: `qualityguard rules explain PRD-ENV-001`

## PRD-ENV-002 Production never uses test or development resources
high | conditional | fix risk moderate | autofix none | requires: none
Intent: Production pointing at sandbox payment keys or dev databases loses money or data.
Checks:
  - Check production config has no localhost, sandbox or test credentials.
Mode: ai-assisted. Look in: **/*.{ts,js,py,go,rb,php,java,kt,cs,dart,swift,json,yaml,yml,env,toml,plist,xcconfig,gradle} | localhost, 127.0.0.1, 10.0.2.2, *.test, *.local hosts in config | sandbox, staging and dev hosts in production config files | sk_test_, pk_test_, rk_test_ key prefixes and test webhook secrets | sandbox switches: sandbox: true, useSandbox, test mode flags
FAIL when:
  - Production config contains localhost, a sandbox host or a dev database
  - Production build uses test or sandbox credentials
PASS/ACCEPT when:
  - Production config and build settings reference only production endpoints and live keys
  - Intentional canary tests against sandbox systems (per exceptions)
  - Sandbox mode controlled by a verified environment switch that production builds set to off
Exceptions:
  - Intentional canary tests against sandbox systems.
Full procedure and acceptance criteria: `qualityguard rules explain PRD-ENV-002`

## PRD-ENV-003 Feature flags have owners and expiry
low | optional | fix risk low | autofix none | requires: none | confirm: Project uses feature flags or remote config toggles
Intent: Stale flags multiply code paths and bugs.
Checks:
  - Check flags have an owner and removal criteria and long-lived flags are reviewed.
Mode: ai-assisted. Look in: flag definitions: LaunchDarkly, Unleash, Flagsmith, Firebase Remote Config, feature flag config files | flag checks: isEnabled, featureFlag(, flags.get, useFlag, FeatureFlag. calls | owner or expiry metadata in flag config, flag comments or flag service records
FAIL when:
  - Flags have no owner or removal criteria and have been at full rollout for a long time
  - Dead code remains guarded by a flag that no longer exists
PASS/ACCEPT when:
  - Every flag has an owner and removal criteria, or is documented as a permanent kill switch
  - Permanent operational kill switches documented as permanent (per exceptions)
  - Flag service that records owner and age automatically
Human evidence needed: Export from the flag service showing owner and creation date for each flag, when flags are managed outside the repository.
Exceptions:
  - Permanent operational kill switches.
Full procedure and acceptance criteria: `qualityguard rules explain PRD-ENV-003`

## PRD-CRS-001 Crash reporting active in release builds
medium | recommendation | fix risk low | autofix none | requires: none
Intent: Release crashes without reporting are invisible until users complain.
Checks:
  - Check release builds initialise crash reporting with symbol upload and privacy-safe context.
Mode: ai-assisted. Look in: **/*.{dart,kt,java,swift,m,ts,tsx,js,py,go,rb,php,cs} | crash SDK init: Sentry.init, sentry_flutter, SentryFlutter.init, FirebaseCrashlytics, Crashlytics, Bugsnag, Datadog RUM init | release pipeline steps: sentry-cli upload, dSYM upload, mapping.txt upload, source map upload, crashlytics upload-symbols | crash reporter option callbacks: beforeSend, scrubbing or PII filter settings
FAIL when:
  - Crash reporter is initialized only in debug or development builds
  - Release pipeline has no symbol, dSYM, mapping or source map upload step
PASS/ACCEPT when:
  - Reporter initializes in release builds, symbol upload runs in the release pipeline, and personal data is filtered before sending
  - Platform vendor crash reports (Play Console vitals, App Store crash reports) used as the reporting channel
  - Other telemetry that captures crashes in internal builds (per exceptions)
Runtime check: In a release candidate, trigger a test crash and confirm it appears in the crash tracker with symbolicated frames.
Exceptions:
  - Internal builds with other telemetry.
Full procedure and acceptance criteria: `qualityguard rules explain PRD-CRS-001`

## PRD-LIC-001 Dependency license compliance check
medium | recommendation | fix risk moderate | autofix none | requires: none | confirm: Project distributes software to users or third parties
Intent: Incompatible licenses create legal risk once software is distributed.
Checks:
  - Check an inventory or scanner records dependency licenses and flags disallowed ones per project policy.
Mode: ai-assisted. Look in: license tooling: license-checker, license-report, pip-licenses, go-licenses, cargo-deny, flutter pub licenses, Gradle license plugins | committed license inventories or NOTICE and THIRD_PARTY files | CI steps that run a license scan | project allow or deny list of licenses
FAIL when:
  - Software is distributed and no license inventory or scanner exists
  - Inventory lists a license the project's allow or deny list disallows, with no documented exception
PASS/ACCEPT when:
  - A license scan runs in CI or at release, and no disallowed license is listed without a documented exception
  - Internal-only tools never distributed (per exceptions)
  - Legal review documented for a specific dependency exception
Human evidence needed: The organization's written license allow list and any approved exceptions, which the repository cannot show.
Exceptions:
  - Internal-only tools never distributed.
Full procedure and acceptance criteria: `qualityguard rules explain PRD-LIC-001`

## PRD-INT-001 Dependency integrity via lockfiles and checksums
low | recommendation | fix risk low | autofix none | requires: none
Intent: Without pinned hashes a dependency substitution goes unnoticed.
Checks:
  - Check lockfiles are committed and include integrity hashes where the ecosystem supports them.
Mode: ai-assisted. Look in: lockfiles: package-lock.json, yarn.lock, pnpm-lock.yaml, Podfile.lock, Package.resolved, pubspec.lock, gradle.lockfile, Cargo.lock, go.sum, poetry.lock, uv.lock | dependency manifests: package.json, pubspec.yaml, Podfile, build.gradle, Cargo.toml, go.mod, pyproject.toml, requirements.txt | .gitignore entries that exclude lockfiles | requirements files with --hash entries
FAIL when:
  - An application has a dependency manifest but its lockfile is missing or git-ignored
  - Lockfile lacks integrity hashes in an ecosystem that records them
PASS/ACCEPT when:
  - Lockfile is committed and records integrity data for each resolved dependency
  - Library packages that intentionally omit lockfiles (per exceptions)
  - Registry proxy that enforces integrity checks
Exceptions:
  - Libraries that intentionally omit lockfiles.
Full procedure and acceptance criteria: `qualityguard rules explain PRD-INT-001`

## PRD-VUL-001 Known-vulnerable dependencies are triaged before release
low | recommendation | fix risk moderate | autofix none | requires: none
Intent: Shipping dependencies with known exploitable issues carries avoidable risk.
Checks:
  - Check a vulnerability scan runs and high-severity findings have a fix or accepted-risk record.
Mode: ai-assisted. Look in: audit commands: npm audit, pnpm audit, yarn audit, pip-audit, safety, osv-scanner, govulncheck, cargo audit, bundle audit, flutter pub outdated | CI scan steps in .github/workflows, release scripts, Makefile | dependency bot configs: dependabot.yml, renovate.json | triage records: audit ignore files, osv-scanner.toml, .snyk, accepted-risk docs
FAIL when:
  - No vulnerability scan is configured in CI or the release process
  - High advisory appears in scan output with no fix and no accepted-risk record
PASS/ACCEPT when:
  - Scan runs at release and every high advisory has a fix or a recorded accepted-risk entry
  - Dev-only dependencies that do not ship, verified against the production dependency list
  - Advisory marked not-affected with a written justification
  - Dependency vulnerability scanning provided by the hosting platform or an external service rather than a CI step in this repository
Runtime check: Run the project's audit command against the release lockfile and compare the high and critical results with the triage records.
Exceptions:
  - Dev-only dependencies not shipped.
Full procedure and acceptance criteria: `qualityguard rules explain PRD-VUL-001`

## PRD-SBM-001 Software bill of materials produced
informational | optional | fix risk low | autofix none | requires: none
Intent: An SBOM speeds response when a new vulnerability is announced.
Checks:
  - Check releases publish an SBOM in a standard format.
Mode: ai-assisted. Look in: SBOM tools: cyclonedx, cdxgen, syft, spdx-sbom-generator, microsoft sbom-tool | SBOM output names: sbom.json, bom.xml, *.spdx.json, *.cdx.json | release workflow files in .github/workflows, Makefile release targets, Fastlane lanes | release artifact upload steps: gh release upload, store upload, registry push
FAIL when:
  - Release pipeline produces artifacts with no SBOM step
  - SBOM is generated only in a non-standard format
PASS/ACCEPT when:
  - Release step writes a CycloneDX or SPDX SBOM for each artifact and attaches it to the release
  - Registry or platform that generates an SBOM for the published artifact
  - Internal tools (per exceptions)
Exceptions:
  - Internal tools.
Full procedure and acceptance criteria: `qualityguard rules explain PRD-SBM-001`

## HYG-DED-001 Registered routes and screens are reachable from the product
low | recommendation | fix risk low | autofix none | requires: none
Intent: Routes or screens left registered after their entry points were removed ship as dead code and can be opened through deep links to stale UI.
Checks:
  - List route definitions and named screen registrations in the router, navigation graph or page directory
  - Search for push, navigate or link references to each route
  - Check routes without any reference are removed or documented as deep-link only
Mode: ai-assisted. Look in: "**/*{route,router,routes,navigation,app_router,pages}*.{dart,ts,tsx,js,jsx,swift,kt,vue}" | Identifiers: GoRoute, MaterialPageRoute, Navigator.pushNamed, NavigationStack, NavHost, composable(, createBrowserRouter, Route path=
FAIL when:
  - A legacy onboarding route remains registered with no call site and renders an outdated screen if typed in a URL
  - Settings sub-route for a removed feature still compiles into the bundle and is reachable by URL
PASS/ACCEPT when:
  - Each route has a live entry point or a documented external reason
  - Route kept for deep links
  - Route used by a server-driven screen key
Exceptions:
  - Routes used by push notifications, deep links or web URLs that are referenced outside the code
Full procedure and acceptance criteria: `qualityguard rules explain HYG-DED-001`

## HYG-SDK-001 Unused SDK packages are removed from dependencies and launch code
low | recommendation | fix risk low | autofix none | requires: none
Intent: An SDK that is declared and initialized but no longer used adds startup cost, permissions surface and data-collection disclosure obligations.
Checks:
  - Compare declared third-party SDK dependencies against their imports or initialization calls
  - Check SDKs that are initialized at launch but have no feature consuming them
  - Check removed SDKs are also removed from manifests, permissions and privacy declarations
Mode: ai-assisted. Look in: "pubspec.yaml", "package.json", "build.gradle*", "libs.versions.toml", "Podfile", "Package.swift" | For each SDK, search imports and init calls in source
FAIL when:
  - Crash SDK declared and initialized at launch while no code captures errors through it and its manifest permission remains
  - Old attribution SDK still initialized in main, although no feature reads from it
PASS/ACCEPT when:
  - Each shipped SDK has a live use and manifest or privacy entries match what is actually used
  - Plugin registered in native code only
  - Dev-only dependency
Exceptions:
  - SDKs loaded for native side effects such as attribution, registered in the platform project and documented
Full procedure and acceptance criteria: `qualityguard rules explain HYG-SDK-001`

## HYG-STB-001 Unimplemented stubs are not reachable from user actions
medium | recommendation | fix risk low | autofix none | requires: none
Intent: Stub code that throws, logs or returns fake success reached from a real user action produces a crash or a false result in production.
Checks:
  - Search for stub markers: NotImplementedError, UnimplementedError, TODO in code paths, 'not implemented', empty handlers, return true placeholders
  - Trace whether each stub is reachable from a visible control or a route
  - Check stubs that return success values are not reachable in release
Mode: ai-assisted. Look in: "**/*.{dart,ts,tsx,js,jsx,swift,kt,java,py,go}" | Identifiers: NotImplementedError, UnimplementedError, UnsupportedOperationException, fatalError("TODO, TODO(, todo!(, throw new Error('Not implemented'), return true // stub
FAIL when:
  - Export button calls an export function that throws NotImplementedError on web builds
  - Restore purchases handler returns success without contacting the store
PASS/ACCEPT when:
  - Every reachable path is implemented or hidden, and no stub reports fake success
  - Abstract method overridden everywhere
  - Stub only in test or example code
Exceptions:
  - Stubs in abstract base classes that every concrete implementation overrides
Full procedure and acceptance criteria: `qualityguard rules explain HYG-STB-001`

## HYG-CMT-001 Commented-out functional code is removed from shipped sources
low | recommendation | fix risk trivial | autofix none | requires: none
Intent: Large commented-out blocks that once ran hide what the code does and get re-enabled by accident.
Checks:
  - Search source files for multi-line blocks of commented code that still look like executable statements
  - Check whether the block is a reference note with a reason or abandoned code
  - Check whether a comment-out switch guards production behavior
Mode: ai-assisted. Look in: "**/*.{dart,ts,tsx,js,jsx,swift,kt,java,py,go,rb,php,cs}" | Multi-line comment blocks (/* */, /// with statements, consecutive // lines ending in ; or {)
FAIL when:
  - A 120-line commented block holds the old checkout validation that was disabled during a release and never removed
  - Commented-out call to a payment capture left next to the active code path
PASS/ACCEPT when:
  - Disabled logic is removed or explicitly documented behind a flag
  - Documentation example in a doc comment
  - License header
Exceptions:
  - Short example snippets in documentation comments that are explicitly marked as examples
Full procedure and acceptance criteria: `qualityguard rules explain HYG-CMT-001`
