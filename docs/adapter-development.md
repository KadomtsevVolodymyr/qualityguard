# Adapter development

An adapter describes one technology (framework, platform, language, database, service, infrastructure or protocol): how to recognize it, what an agent should look for, what is checked by code and what is not. There are 36 adapters under `adapters/<name>/`, each with `adapter.yaml` and a guidance file.

`qualityguard adapters list` prints one row per adapter: kind, `executable` or `documentation-only`, number of attached validators, and parsing kind.

## adapter.yaml schema (`adapters.ts`, strict)

```yaml
name: docker                 # lowercase, hyphen separated; must equal the directory name
title: Docker (container images and Compose)
kind: infrastructure         # framework | platform | language | database | service | infrastructure | protocol
status: guidance             # detection-only | guidance
detects:
  files: [Dockerfile]
  dependencies: []
  content: ["FROM "]
capabilities:
  detection: true
  aiGuidance: true           # must be true; adapters without guidance are rejected
  staticValidators: [INF-DOC-001]   # rule IDs; must match the derived list exactly
  runtime: false
limitations:                 # at least one entry of 5+ characters; be explicit about what is NOT covered
  - "Does not pull or scan images."
versionNotes: []
guidance: guidance.md        # file inside the adapter directory
```

The `executable` block is computed, not authored: the loader fills `{validators, ruleIds, parsing, documentationOnly}` by matching registered validators to the adapter (below). Do not write it in the YAML.

Loader errors (`adapters list` exits 1 on any): missing or invalid `adapter.yaml`, name differs from directory, guidance file not found, `aiGuidance` not true, a listed static validator that is not registered or does not apply to this adapter, and an applicable registered validator that is missing from `capabilities.staticValidators`.

`detects` is descriptive. Technology and capability detection that drives applicability is implemented in `packages/core/src/discovery.ts` and `capabilities.ts`; editing `detects` does not change what the engine detects.

## Executable vs documentation-only

An adapter is executable when at least one registered validator applies to it; otherwise it is documentation-only (for example dotnet, firebase, gitlab-ci, go, graphql, grpc, laravel, mongodb, rails, redis, spring-boot, supabase, websocket at the time of writing). Documentation-only adapters still add value: their `guidance.md` is what an agent reads, and `limitations` says so. Never describe a documentation-only adapter as checked by code.

Which validators belong to which adapter is derived in `adapters.ts` from two tables:

- `adapterStacks`: adapter name to technology stacks (`dart`, `android`, `ios`, `rn`, `js-backend`, `js-web`, `jsx`, `vue`, `svelte`, `py`, `docker`, `k8s`, `gha`, `terraform`, `sql-code`, `express`);
- `validatorStacks`: rule ID to the stacks its validator covers.

A validator applies to an adapter when their stacks overlap and the rule's `technologies` (or `universal`) and `platforms` fit the adapter. An adapter missing from `adapterStacks` is always documentation-only.

## Validators contract

A validator is an object with `ruleId`, `adapter` (the validator's own family name, used in the cache key), optional `parsing`, `supports(manifest)` and `run(context)`.

- `supports` decides from the discovered manifest (technologies, capabilities, file list) whether the validator is relevant; return false to skip silently.
- `run` returns zero or more hits `{location: {file, line?}, observed, evidence, confidence}`. Read files only through `context.readFile` so reads are shared and recorded for cache invalidation.
- A thrown error becomes ERROR for the rule; it does not fail the audit.
- No hits means PASS with the text "static checks ... found no violations (does not prove runtime behavior)".
- `observed` and `evidence` are redacted before they enter a finding.

## AST vs pattern

`parsing` states how a validator reads code, and the adapter reports the strongest kind among its validators (`ast`, then `structured`, then `pattern`):

- `ast`: JavaScript, TypeScript, JSX and TSX parsed with the TypeScript compiler API (`validators/ast-*.ts`, `ast-util.ts`). Only script files under 512 KB, excluding `.d.ts` and test paths. Templates in HTML, Vue and Svelte and non-JS languages are not parsed by this path.
- `structured`: files with a defined format parsed as structure (Android manifests, Gradle, iOS plists, `pubspec.yaml`), implemented by careful scanning.
- `pattern`: regular expressions or line scanning, for example Dockerfile instructions, Python, Kubernetes and GitHub Actions. There is no Dart parser; Dart validators use scanning helpers (`mobile-util.ts`). Patterns can miss valid equivalents and can match code in unusual contexts; keep confidence at `medium` unless the match is exact.

Say which one applies in the adapter's `limitations`, as the existing adapters do.

## Steps to add an adapter

1. Create `adapters/<name>/adapter.yaml` and `guidance.md` (where the code lives, what to verify, known false positives, version notes). Verify framework facts against current documentation before writing them down.
2. If validators exist or will exist: register them (see `docs/rule-authoring.md`), add the adapter to `adapterStacks` in `adapters.ts`, and list every derived rule ID in `capabilities.staticValidators`.
3. Make sure `discovery.ts` detects the technology, or the rules' `technologies` will never match and its rules will be NOT_APPLICABLE.
4. `qualityguard adapters list` must exit 0; then `npm test`.
