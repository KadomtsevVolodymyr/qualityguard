# Rule authoring

A rule is one YAML file under `rules/<category>/<id-lowercase>.yaml` (the loader reads every `.yaml` and `.yml` file under `rules/` recursively). Rules are the single source of truth: skills reference rule IDs and must not copy rule text. Everything is written in English.

## Schema (`packages/core/src/rule-schema.ts`)

The schema is strict; unknown keys are errors.

| Field | Required | Notes |
| --- | --- | --- |
| `id` | yes | `PREFIX-GROUP-NNN`: two segments of 2 to 6 capital letters, then three digits. Unique |
| `version` | yes | semver `x.y.z`. Part of the result cache key: bump it when the check changes |
| `title` | yes | at least 5 characters |
| `category`, `subcategory` | yes | free text, at least 2 characters |
| `status` | yes | `draft`, `active`, `deprecated`, `superseded`. Only `active` rules run; others report NOT_CHECKED |
| `classification` | yes | `mandatory`, `conditional`, `recommendation`, `optional`. Mandatory rules must cite a source from a binding provider (`apple` or `google`); use `conditional` for standards guidance |
| `severity` | yes | `critical`, `high`, `medium`, `low`, `informational` |
| `fixRisk` | yes | `trivial`, `low`, `moderate`, `high`, `critical` |
| `autofix` | yes | `none`, `conditional`, `safe`. Anything but `none` needs `remediation.preserveBusinessLogic: true`; with `fixRisk` high or critical it also needs `remediation.requiresApproval: true` |
| `owner` | yes | |
| `platforms` | yes | at least one. `universal` matches everything; otherwise `ios`, `android`, `web`, `backend` map to technologies (see `applicability.ts`) |
| `technologies` | yes | at least one; `universal` or detected technology names such as `flutter`, `express`, `nodejs`, `react` |
| `verificationMethods` | yes | non-empty subset of `static`, `runtime`, `manual`, `ai-assisted` |
| `implementationStatus` | yes | `specified`, `manual-only`, `ai-instructed`, `ai-evaluated`, `static-validator`, `runtime-validator` (see below) |
| `applicability` | no | free-form map of hints. Not evaluated by the engine today |
| `requires` | no | capability names that must be detected (see below) |
| `agentConditions` | no | statements an agent must confirm; while present the engine reports NEEDS_MANUAL_REVIEW instead of running validators |
| `audit` | conditional | the audit block, see below |
| `intent`, `checks`, `acceptanceCriteria`, `evidence.required`, `remediation` | yes | `remediation` needs the booleans `preserveBusinessLogic`, `preserveDesignSystem`, `allowNewDependencies`, `requiresApproval`, optional `template` (used as the recommendation text of validator findings) |
| `exceptions`, `falsePositiveIndicators` | no | documentation for agents and reviewers |
| `references` | no | `{sourceId, section?, verifiedOn?}`; `sourceId` must exist in `registries/sources/*.yaml` |
| `dependsOn`, `conflictsWith`, `supersedes` | no | must name existing rules |
| `regions`, `effectiveFrom`, `expiresOn`, `fixtures`, `complianceMapping` | no | metadata; not evaluated by the engine |

Cross-rule checks in `rule-loader.ts`: duplicate IDs, unknown related rules, mandatory without references, AI-instructed, AI-evaluated or manual-only status without an `audit` block, manual-only without `audit.manualEvidence`, `audit.mode: runtime` without `audit.runtimeCheck`, `static-validator` status without the `static` verification method, and unknown capability names in `requires`. `qualityguard rules validate` additionally checks that `static-validator` status and a registered validator go together in both directions.

## Audit block

```yaml
audit:
  mode: ai-assisted        # ai-assisted | deterministic | runtime | manual
  discover: ["Where to look, one hint per item"]            # at least 1
  procedure: ["Step one of the audit", "Step two"]          # at least 2, 10+ chars each
  validEquivalents: ["A shared wrapper that already does it"]
  failSignals: ["What proves a violation"]                  # at least 1
  passSignals: ["What proves compliance"]                   # at least 1
  runtimeCheck: "Required when mode is runtime"
  manualEvidence: "Required for manual-only rules"
```

The block is rendered into `skills/<skill>/references/rules-<topic>.md` by `skills build`, which is what the agent reads. Write `validEquivalents` carefully: they are how the Sufficiency Policy ("different is not incorrect") reaches the agent.

## Implementation status and what the engine does

| `implementationStatus` | Engine behavior without a matching validator |
| --- | --- |
| `static-validator` | A validator must be registered (checked by `rules validate`). Runs and gives PASS or FAIL |
| `ai-instructed`, `ai-evaluated` | NEEDS_AI_REVIEW, or NEEDS_RUNTIME_TEST when `audit.mode` is `runtime` |
| `manual-only` | NEEDS_MANUAL_REVIEW |
| `specified`, `runtime-validator` | NOT_CHECKED. Do not use for new rules: there is no audit block and no runtime-validator mechanism that maps to a rule status |

## Capabilities (`requires`)

`requires` lists names from `capabilities.ts`. A rule whose required capability is not detected is NOT_APPLICABLE; an unknown name fails validation (`unknown capability <name> in requires`). Current names: editableTextInput, validatedForm, userAuthentication, socialLogin, tokenSession, httpClient, httpServer, listEndpoints, graphql, grpc, websockets, webhookReceiver, webUi, serverRendering, serviceWorkerPwa, mobileApp, pushNotifications, deepLinks, runtimePermissions, localPersistence, purchases, paymentProvider, sqlDatabase, nosqlDatabase, schemaMigrations, backgroundJobs, containers, kubernetes, ciPipeline, analyticsSdk, adsSdk, locationData, cameraOrMedia, fileUpload, webViewContent, localization, darkModeSupport, aiProvider, backendAsAService, automatedTests, structuredLogging, userGeneratedContent, multiTenant.

To add a capability, add a detector (a `path` and/or `content` regex) to `capabilityDetectors`. Detection is heuristic: it scans the first 512 KB of source files in the supported extensions and can be wrong in both directions, which is why a capability is evidence, not proof, of a feature.

## Sufficiency Policy in a rule

`policies/quality-sufficiency-policy.md` governs what an agent may report. When writing a rule:

- state objectively checkable `failSignals`; do not encode preferences (naming, file length, test counts);
- list the valid alternatives in `validEquivalents` so an agent returns PASS or ACCEPTED, not FAIL;
- use severity for realistic impact; do not inflate;
- use `classification: optional` for useful but non-essential practices (agents report them as OPTIONAL, hidden by default).

## Workflow

1. Create the YAML file. Add the ID to a skill topic (`topics.yaml`) and to the skill's `metadata.rules` (see `docs/skill-authoring.md`).
2. `qualityguard rules validate`
3. `qualityguard skills validate`
4. `qualityguard skills build` (CI fails when generated references are out of date)
5. `npm test`

## Adding a validator

1. Write a module in `packages/core/src/validators/` exporting `StaticValidator` objects: `{ruleId, adapter, parsing, supports(manifest), run(context)}`. `run` returns hits with `location` (file, line), `observed`, `evidence` and `confidence`; it must read files through `context.readFile` (reads are shared across validators and drive cache invalidation). `parsing` is `ast`, `structured` or `pattern`; be honest about it, it is shown in `adapters list`.
2. Register it in the family index (`mobile-index.ts`, `server-index.ts`, `ast-index.ts`) or in `validators/index.ts`.
3. Map the rule to technology stacks in `validatorStacks` in `adapters.ts`, and list the rule under `capabilities.staticValidators` of every adapter it applies to (`adapters list` and the loader report mismatches in both directions).
4. Set the rule's `implementationStatus: static-validator` and include `static` in `verificationMethods`.
5. Add fixtures under `fixtures/validators/<family>/positive` and `negative` (including near-misses) and a test under `packages/core/test/validators-<family>.test.ts`.
6. `npm test`, `npm run validate`.

Prefer precision to recall. A hit with `confidence: high` should be an exact structural match.

## Adding a fixer

A fixer is `{ruleId, propose(finding, read)}` returning line edits (`{line, oldText, newText}`) or `undefined` when no safe change exists. Add it to `packages/core/src/fixers/` and export it from `fixers/index.ts` (`moreFixers`). The rule must have `autofix` other than `none`. Fixers never touch tests, goldens or snapshots (the planner excludes such files). Add tests in `packages/core/test/fixers.test.ts` with fixtures in `fixtures/fixers`. See `docs/guides/remediation.md`.

## Adding an adapter

See `docs/adapter-development.md`.
