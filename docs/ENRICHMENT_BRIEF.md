# Rule enrichment brief (AI-assisted operationalization)

Goal: make every assigned rule executable by a coding agent that has only the skill folder, repository access and no prior knowledge. Review each rule critically while enriching it.

## Per-rule output (JSON object keyed by rule ID, applied with `node scripts/apply-enrichment.mjs <patch.json>`)
Patch fields allowed: requires, agentConditions, audit, implementationStatus, classification, severity, fixRisk, autofix, platforms, technologies, title, intent, checks, acceptanceCriteria, exceptions, falsePositiveIndicators, verificationMethods, applicability, dependsOn, conflictsWith, supersedes, or `{"remove": true}` for a true duplicate.
Read the rule YAML first. Do not change `id`, `references`, `version`. Keep existing text unless it is wrong, vague or contradictory (then improve it).

### `requires` (deterministic applicability)
Canonical capability names ONLY (see packages/core/src/capabilities.ts, e.g. editableTextInput, validatedForm, userAuthentication, tokenSession, httpClient, httpServer, listEndpoints, webUi, mobileApp, pushNotifications, deepLinks, runtimePermissions, localPersistence, purchases, paymentProvider, sqlDatabase, nosqlDatabase, schemaMigrations, backgroundJobs, containers, kubernetes, ciPipeline, analyticsSdk, adsSdk, locationData, cameraOrMedia, fileUpload, webViewContent, localization, darkModeSupport, aiProvider, backendAsAService, automatedTests ...). A rule applies only if ALL listed are detected, so use only capabilities truly necessary. Use `[]` when the rule applies to every project of its platform/technology.
### `agentConditions`
Short natural-language conditions the agent must confirm for things detection cannot know (e.g. "App targets children", "Subscriptions unlock paid content"). Empty when none.
### `audit` (mandatory for every rule)
- mode: `ai-assisted` (agent reads code), `runtime` (needs a running app/server; add runtimeCheck), `manual` (human/console evidence; add manualEvidence), `deterministic` only if a trivial exact-match check suffices.
- discover: where to look: file globs and identifiers/APIs to search (framework-specific variants for Flutter, React Native, SwiftUI/UIKit, Compose/Views, React/Next/Vue/Angular, Express/Nest, FastAPI/Django, Firebase, Supabase when relevant).
- procedure: ordered, concrete steps (3-6) an agent can follow, including how to rule out a shared wrapper/global handler before reporting.
- validEquivalents: other legitimate implementations that must NOT be reported.
- failSignals / passSignals: concrete observable evidence for FAIL vs PASS.
- runtimeCheck: exact scenario to run when static reading cannot establish behavior.
- manualEvidence: precisely which console/account/metadata evidence a human must supply.
### implementationStatus
Set `ai-instructed` for mode ai-assisted/runtime/deterministic rules, `manual-only` for mode manual. Never `ai-evaluated`, `static-validator`, `runtime-validator`.
### Review duties
Fix wrong severity/classification (`mandatory` only with a binding store-policy source; keep as is for APL/GPL), vague checks, unrealistic fixRisk (anything touching auth, payments, schema, API contracts, permissions: autofix `none`), missing exceptions, contradictory rules (use conflictsWith) and genuine duplicates (remove one with `{"remove": true}` and list it in your report). Do not invent policy facts. Do not edit APL/GPL `references` or claim anything about policy text you have not been given.

## Process
Work in batches of ~25 rules: read YAML files (`rules/<area>/*.yaml`), write a batch patch JSON into the scratchpad directory you were given, apply it, repeat. After all batches run `node apps/cli/dist/src/main.js rules validate` (do not run npm build/test; retry if dist is mid-rebuild). English only, no git. Report: rules enriched, removed IDs, rules whose severity/classification you changed (count), anything unresolved, in under 120 words.

## Resume rule
Skip any rule whose YAML already contains an `audit:` block (it was enriched by an earlier run). Only enrich rules without one.
