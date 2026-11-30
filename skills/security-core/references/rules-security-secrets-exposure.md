# security-secrets-exposure: rule instructions

Generated from the rule registry. Do not edit by hand.

## SEC-SCR-001 No hardcoded secrets in source
critical | conditional | fix risk high | autofix none | requires: none | confirm: Matched value is confirmed as an active credential, not a placeholder or public identifier
Intent: Prevent credentials from living in version-controlled source where anyone with repo access can extract them.
Checks:
  - Scan source and config for API keys, private keys, passwords, and tokens assigned to string literals
  - Check for high-entropy strings and well-known key prefixes in non-test code
Mode: ai-assisted. Look in: Tracked source and config: grep for api_key, apiKey, secret, password, token, private_key, BEGIN PRIVATE KEY, AKIA, sk_live_, sk_test_, ghp_, xox, AIza | Config files: .env.example, config/*.yml, appsettings.json, application.properties, Info.plist, strings.xml, firebase config | Test fixtures and CI files that may contain real values
FAIL when:
  - Live private key or sk_live_ key literal in tracked source
  - Password literal assigned in a config file used in production
PASS/ACCEPT when:
  - Secrets read from env, secret manager, or runtime injection
  - Only placeholders and documented public identifiers in source
  - Public identifiers documented as client-safe by the vendor
  - Placeholder values such as YOUR_API_KEY or fixtures marked fake
Exceptions:
  - Public identifiers designed to be shipped, such as publishable analytics keys
Full procedure and acceptance criteria: `qualityguard rules explain SEC-SCR-001`

## SEC-SCR-002 No secrets in git history or committed env files
high | conditional | fix risk moderate | autofix none | requires: none | confirm: Rotation status of any historically committed secret is known to the team
Intent: Ensure secrets removed from the working tree are also gone from history and that .env files are not tracked.
Checks:
  - Check that .env, keystore, and credential files are listed in .gitignore and not tracked
  - Inspect history for previously committed secrets
Mode: ai-assisted. Look in: .gitignore entries for .env, *.jks, *.keystore, *.p12, *.p8, *.pem, google-services.json, credentials files | git ls-files output for env and credential files | git log -p or git log -S for previously committed secret patterns (only when history access is in scope)
FAIL when:
  - .env tracked in git ls-files
  - Credential file tracked, such as a keystore or service account JSON
  - Secret pattern found in git history with no rotation evidence
PASS/ACCEPT when:
  - Env and credential files ignored and untracked
  - History clean or secrets rotated with evidence
  - .env.example with empty or placeholder values tracked
  - Secrets removed from history with a documented rotation
Exceptions:
  - Example env templates that contain only placeholders
Full procedure and acceptance criteria: `qualityguard rules explain SEC-SCR-002`

## SEC-SCR-003 Secrets not embedded in mobile app binaries
high | conditional | fix risk moderate | autofix none | requires: mobileApp | confirm: Vendor documentation confirms the key is client-safe
Intent: Server-side credentials must never ship inside an app package, because binaries can be unpacked and strings extracted.
Checks:
  - Look for server API secrets, private keys, and database credentials in assets, plist, gradle config, Dart defines, and build constants
  - Verify privileged calls are proxied through a backend
Mode: ai-assisted. Look in: Mobile assets and config: android/app/src/main/assets, ios Runner Info.plist, GoogleService-Info.plist, android/local.properties, build.gradle buildConfigField, Dart --dart-define values, .xcconfig files | Constants files: config.dart, Constants.swift, BuildConfig.java, env.ts for React Native or Expo extra fields | Bundled JSON or asset files with service account, private key, or database connection strings
FAIL when:
  - Service account JSON or private key bundled in the app
  - Server API secret passed as a build define or in strings.xml
  - Database credentials in a bundled config file
PASS/ACCEPT when:
  - Only client-scoped keys in the binary
  - Privileged operations go through a backend
  - Publishable or client-scoped key documented as safe for the client
  - Key restricted to the app bundle ID or package name and documented as public
Exceptions:
  - Publishable keys that the vendor documents as client-safe
Full procedure and acceptance criteria: `qualityguard rules explain SEC-SCR-003`

## SEC-SCR-004 Secrets not exposed in web client bundles
high | conditional | fix risk moderate | autofix none | requires: webUi
Intent: Prevent bundlers from inlining server secrets into JavaScript that every visitor downloads.
Checks:
  - Check env variables exposed to the browser through public prefixes or define plugins
  - Search built bundles and source maps for secret values
Mode: ai-assisted. Look in: Env files and frontend configs: .env, .env.local, next.config.js env, vite.config.ts define, NEXT_PUBLIC_, VITE_, REACT_APP_, NUXT_PUBLIC_, PUBLIC_ prefixes | Bundler define and plugin config: webpack DefinePlugin, esbuild define, Vite envPrefix | Source map settings: productionBrowserSourceMaps, sourcemap: true, devtool settings in production
FAIL when:
  - NEXT_PUBLIC_ or VITE_ variable holding a secret or private API key
  - Production source maps publicly served with server code
  - Build output contains a server secret string
PASS/ACCEPT when:
  - Public variables hold only publishable or public configuration
  - Production source maps disabled or private
  - Public prefix used for a publishable key or public base URL
  - Source maps generated and uploaded privately to the error tracker
Exceptions:
  - Publishable keys such as a payment publishable key
Full procedure and acceptance criteria: `qualityguard rules explain SEC-SCR-004`

## SEC-SCR-005 Secrets absent from CI configuration in plain text
high | conditional | fix risk moderate | autofix none | requires: ciPipeline
Intent: Keep pipeline credentials in the CI secret store so that config files and logs cannot leak them.
Checks:
  - Inspect workflow and pipeline files for inline tokens or passwords
  - Check build scripts that echo environment variables
Mode: ai-assisted. Look in: .github/workflows/*.yml, .gitlab-ci.yml, bitrise.yml, codemagic.yaml, Jenkinsfile, azure-pipelines.yml, cloudbuild.yaml, fastlane/Fastfile | Inline secret values in env blocks: literal tokens, passwords, or keys written in the workflow file | Echo or print statements that output environment variables or secret variables
FAIL when:
  - API token literal in a workflow env block
  - echo $DEPLOY_TOKEN or equivalent in a step
  - Keystore password written into a committed Fastfile
PASS/ACCEPT when:
  - All credentials referenced from the secret store
  - No command prints secret variables
  - References to platform secret store such as secrets.NAME or masked variables
  - Non-sensitive config such as region names or build numbers inline
Exceptions:
  - Non-sensitive variables like region names
Full procedure and acceptance criteria: `qualityguard rules explain SEC-SCR-005`

## SEC-SCR-006 Secret rotation plan and scoped credentials
medium | recommendation | fix risk moderate | autofix none | requires: none
Intent: Limit blast radius of leaked credentials through least-privilege scopes and a documented rotation path.
Checks:
  - Check that API keys use minimum scopes and per-environment separation
  - Look for a documented rotation procedure or automated rotation
Mode: manual. Look in: Third-party credential config: API key definitions in config files and secret manager entries | Vendor console scope settings (Stripe restricted keys, AWS IAM policies, Google Cloud service account roles) | Rotation runbooks: docs/, RUNBOOK, SECURITY.md, ops directories
FAIL when:
  - Production and staging share one unrestricted credential
  - Credential with full admin scope used by the app
  - No owner or rotation method documented for a production credential
PASS/ACCEPT when:
  - Separate per-environment credentials with minimum scopes
  - Documented rotation with an owner
  - Vendor with no scoping options, recorded as a known limitation with a rotation runbook
  - Automated rotation through a secret manager
Human evidence needed: Vendor console screenshots or exports of key scopes and environments, plus the rotation runbook location and last rotation date for each production credential.
Exceptions:
  - Credentials from vendors with no scoping options
Full procedure and acceptance criteria: `qualityguard rules explain SEC-SCR-006`

## SEC-SCR-007 Secret scanning enabled in the pipeline
low | recommendation | fix risk moderate | autofix none | requires: ciPipeline | confirm: Organization-level scanning or hosting-platform push protection is configured outside this repo
Intent: Catch secret leaks before merge through automated detection.
Checks:
  - Look for a secret scanning step or platform feature in CI or pre-commit
  - Verify failures block merges
Mode: ai-assisted. Look in: CI config: .github/workflows, .gitlab-ci.yml, bitrise.yml, Jenkinsfile for gitleaks, trufflehog, detect-secrets, git-secrets, GitHub secret scanning or push protection settings | Pre-commit configs: .pre-commit-config.yaml, lefthook.yml, husky hooks, .githooks | Repository-level config: .gitleaks.toml, .secrets.baseline, .trufflehog configs
FAIL when:
  - Secret scanner step present with continue-on-error: true
  - No scanning step or pre-commit hook in any pipeline or hook config
PASS/ACCEPT when:
  - Blocking scanner runs on every pull request
  - Pre-commit hook scans staged changes
  - Platform push protection enabled and documented
  - Scanner configured at the organization level with blocking mode
  - Secret scanning performed by the hosting platform, a pre-commit hook outside this repository, or an organization-wide scanner
Exceptions:
  - Repositories where the hosting platform already enforces push protection
Full procedure and acceptance criteria: `qualityguard rules explain SEC-SCR-007`

## SEC-SCR-008 Private signing keys and keystores protected
critical | conditional | fix risk high | autofix none | requires: none | confirm: Signing material may exist only in a separate secure store that the repo cannot show
Intent: App signing and release keys grant the ability to impersonate the publisher and must stay out of the repo.
Checks:
  - Check that keystores, .p12, .p8, and provisioning private keys are not committed
  - Verify signing passwords are not stored in gradle.properties tracked files
Mode: ai-assisted. Look in: .jks, .keystore, .p12, .p8, .pem, .mobileprovision, .cer files tracked in git | android/gradle.properties, key.properties, local.properties with storePassword or keyPassword | iOS signing config in project.pbxproj or fastlane match settings; Play App Signing or managed signing references
FAIL when:
  - Release keystore file tracked in git
  - storePassword or keyPassword literal in a tracked gradle.properties
  - p8 or p12 private key committed
PASS/ACCEPT when:
  - Signing files ignored and injected from secure store at build
  - Passwords read from environment
  - Play App Signing with an upload key stored outside the repo
  - Fastlane match with an encrypted certificate repo
Exceptions:
  - Debug keystores used only for local builds
Full procedure and acceptance criteria: `qualityguard rules explain SEC-SCR-008`

## SEC-SCR-009 Third-party API keys restricted by origin or app
medium | conditional | fix risk moderate | autofix none | requires: none
Intent: Client-embedded keys such as maps keys should be restricted so stolen copies are useless elsewhere.
Checks:
  - Check key restrictions by HTTP referrer, bundle ID, package name, or API scope
  - Verify unrestricted keys are not used from clients
Mode: manual. Look in: Client-embedded API keys: Google Maps key in AndroidManifest.xml or AppDelegate, Firebase API key, map or payment publishable keys, analytics write keys | Config where client keys are defined: strings.xml, Info.plist, .env, GoogleService-Info.plist | Restriction settings only visible in vendor consoles
FAIL when:
  - Maps or cloud API key used from the client with no application restriction in the console
  - Unrestricted key with full API scope in client code
PASS/ACCEPT when:
  - Application restriction and API scope limits on each client key
  - Quota alerts configured
  - Publishable key the vendor documents as safe to ship and that has API scope restrictions
  - Key restricted to bundle ID and API scope
Human evidence needed: Vendor console export showing application restrictions and API scopes for each client-embedded key, and the quota alert configuration.
Exceptions:
  - Vendors that do not support restrictions
Full procedure and acceptance criteria: `qualityguard rules explain SEC-SCR-009`

## SEC-SCR-010 Secrets not passed via URL or command-line arguments
medium | recommendation | fix risk moderate | autofix none | requires: none
Intent: Keep secrets out of places where process listings, proxies, and logs record them.
Checks:
  - Look for secrets in query strings or CLI arguments of spawned processes
  - Check shell scripts that expand tokens into command lines
Mode: ai-assisted. Look in: URL construction with credentials: query params named token, key, api_key, secret, password, access_token, signature in URLs | Process spawn with credentials in argv: exec, spawn, subprocess, system with --password, -p, --token, or interpolated secret values | Shell scripts that expand tokens into command lines
FAIL when:
  - API key in a query string sent to a third-party API
  - Password passed as a CLI argument to a spawned process
PASS/ACCEPT when:
  - Credentials sent in headers or request bodies
  - Secrets passed via environment or stdin
  - Signed short-lived download URL
  - Secret passed through stdin, a header, a file with strict permissions, or the environment
Exceptions:
  - Single-use short-lived tokens designed for URLs, such as signed download links
Full procedure and acceptance criteria: `qualityguard rules explain SEC-SCR-010`
