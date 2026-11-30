# Deterministic validator brief

A validator is a TypeScript module implementing `StaticValidator` (packages/core/src/validators/types.ts):
`{ ruleId, adapter, supports(manifest), run(context) -> ValidatorHit[] }`. See validators/flutter-input.ts for the shape.
Rules: strict TypeScript, no ordinary comments (`///` only if essential), no new runtime dependencies, parse structured formats
properly (XML/plist/JSON/YAML via the existing `yaml` dep or careful string scanning; use regex only for token-level checks).
Each validator maps to ONE existing rule ID (find it: `grep -l -i "<topic>" rules/**/*.yaml`; read the rule first and make the
check match its intent/acceptance criteria). Only objectively detectable issues; skip anything needing judgment. Prefer precision
over recall: a false positive is worse than a miss. Every hit needs file, line and an evidence string; confidence `high` only for
exact structural matches, otherwise `medium`.
Deliverables per validator file `packages/core/src/validators/<name>.ts`: export `const <name>Validators: readonly StaticValidator[]`.
DO NOT edit validators/index.ts or any other shared file (the lead wires them). Fixtures: `fixtures/validators/<name>/positive/`
(files that must trigger, each hit asserted by rule and line) and `.../negative/` (correct equivalent implementations that must
produce zero hits, include tricky near-misses). Test file `packages/core/test/validators-<name>.test.ts` using node:test that builds
a context with `discoverProject(dir)` + readFile and asserts positives and negatives; tests must NOT load the rule catalog.
Build with `npx tsc -b` from the repo root (retry if another process is mid-build) and run only your test:
`node --test packages/core/dist/test/validators-<name>.test.js`. After the tests pass, write
`/tmp/qg-patches/validators-<name>.json` mapping each covered rule ID to `{"implementationStatus": "static-validator"}` and apply it with
`node scripts/apply-enrichment.mjs <file>` (the rule must keep `static` in verificationMethods; add via patch if missing,
e.g. `"verificationMethods": [..., "static"]`). English only, no git. Report validators written (rule IDs) and any rules you
considered but rejected as not objectively detectable, in under 100 words.
