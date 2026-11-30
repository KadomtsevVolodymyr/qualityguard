# AI-agent fixture evaluation

Method: 8 blind runs (4 apps, flawed and clean variants) by haiku-class agents following docs/EVAL_BRIEF.md, merged with the deterministic validators through `qualityguard audit --agent-findings`, scored by `qualityguard eval score` against `expected.json`, then every unexpected finding was adjudicated by an independent sonnet agent against the code. Scripts: `scripts/eval-pipeline.sh`, `scripts/eval-summary.mjs`.

Strict precision counts every finding outside the seeded list as false. Adjusted precision counts adjudicated VALID_UNSEEDED findings (real defects the fixture author did not seed; the `clean` fixtures contain such defects) as correct and excludes UNCLEAR/UNADJUDICATED.

| Run | Seeded | TP | FN | Recall | Unexpected | Valid unseeded | False positive | Unclear | Unadjudicated | Strict precision | Adjusted precision |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| flutter-notes-flawed | 19 | 11 | 8 | 0.579 | 22 | 20 | 0 | 2 | 0 | 0.333 | 1 |
| flutter-notes-clean | 0 | 0 | 0 | n/a | 9 | 7 | 0 | 2 | 0 | 0 | 1 |
| react-shop-flawed | 19 | 10 | 9 | 0.526 | 7 | 6 | 1 | 0 | 0 | 0.588 | 0.941 |
| react-shop-clean | 0 | 0 | 0 | n/a | 4 | 2 | 1 | 1 | 0 | 0 | 0.667 |
| express-orders-flawed | 20 | 14 | 6 | 0.7 | 14 | 7 | 7 | 0 | 0 | 0.5 | 0.75 |
| express-orders-clean | 0 | 0 | 0 | n/a | 17 | 6 | 9 | 2 | 0 | 0 | 0.4 |
| store-release-flawed | 19 | 18 | 1 | 0.947 | 4 | 4 | 0 | 0 | 0 | 0.818 | 1 |
| store-release-clean | 0 | 0 | 0 | n/a | 4 | 3 | 0 | 1 | 0 | 0 | 1 |

Aggregate over flawed apps: recall 0.688 (53/77). Adjusted precision over all runs 0.857 (53 TP + 55 valid unseeded vs 18 judged false positives; 8 unclear, 0 not adjudicated). Rules the agents inspected at least once: 277 of the catalog.

Limits: one run per app, one model tier, agents capped at about 45 tool calls so many topics were never opened (those rules stay UNVERIFIED, never PASS). Adjudication is by another model, not by a human. The `clean` fixtures contain real defects the author did not seed, so their finding counts are upper bounds on false positives; the adjudicated columns are the better signal. Fixes made after the final round (privacy-manifest validator scoping, 13 further rule refinements, round-3 findings on lockfile and hygiene rules) are covered by tests but have not been re-run with agents.

## Round 5: quality gate, model routing and audit packs

Raw data: `registries/evaluation-round5.json`. Auditors were haiku; verifiers saw only the compact verification pack plus project code. "Merged" recall credits a seeded rule that a verifier merged into another finding with the same fix.

Same round 4 findings, four configurations (101 seeded, 67 critical or high):

| Configuration | Reported | Recall (rule id / merged) | Critical+high (rule id / merged) | Sample valid kept | Sample noise removed | Estimated strict precision |
| --- | --- | --- | --- | --- | --- | --- |
| No gate | 382 | 76 / 76 | 52 / 52 | 40/40 | 0/20 | 0.74 |
| Static gate | 311 | 76 / 76 | 52 / 52 | 35/40 | 5/20 | 0.77 |
| Haiku verifier | 225 | 66 / 71 | 47 / 49 | 32/40 | 9/20 | 0.83 |
| Sonnet verifier | 234 | 71 / 76 | 49 / 52 | 31/40 | 10/20 | 0.83 |

The sonnet verifier lost no seeded root cause; the haiku verifier lost five. The sample verdicts come from a haiku judge, so "valid lost" and "noise removed" are model opinion, not ground truth.

Previously omitted and new scenarios (pack v2 for flawed apps, pack v1 for clean ones, sonnet verification): recall 36/47 (store-release 15/19, flutter-fitness 13/16, new holdout nest-clinic 8/12), critical+high 28/37, unchanged by the gate. On the four clean apps reported findings went 100 (no gate) to 79 (static) to 64 (sonnet). Estimated strict precision 0.78 over these scenarios and 0.85 on clean apps, low-value rate 0.20, false positive rate 0.02 (haiku-judged sample of 42). The clean fixtures are partial projects with real unseeded defects, so their findings are not all noise.

Tokens for the same app (flutter-fitness): topic files with 4 agents used 880k cache-write, 7.66M cache-read and 237k output tokens; pack v2 with 2 agents used 290k, 1.02M and 122k (recall 12/16 to 13/16). Verification adds about 30k cache-write and 230k cache-read per app with sonnet. About 36k of each agent's first turn is host environment context that QualityGuard does not control. Earlier "tokens per batch" figures (93k to 316k) excluded cache reads.

Trade-offs that remain:
- Topic completeness is lower with packs (flutter-fitness 32/68 complete topics against 50/68): agents answer more rules as unverified. Pack v1 made this much worse and was replaced.
- Store-release recall is lower with packs (15/19) than in round 3 with full topic files (18/19; different agent count, single run). Use full topic files for store release audits.
- All figures are single runs. Neither the 90% recall nor the 90% precision target is met.

## Round 4 (batched audit with coverage manifest)

Haiku agents, blinded copies without `expected.json`. Fixtures: 3 flawed apps, 4 batches each, against independently validated expected sets. Holdouts (`fixtures/holdout/`, authored after the engine changes, no tuning on them): flutter-fitness 4 batches, nextjs-blog and fastapi-tickets 2 batches each. Not run: store-release and all clean variants. Raw data: `registries/evaluation-round4.json`.

| Run | Recall | Reported | Sample valid/low value/false | Precision strict | Precision lenient |
| --- | --- | --- | --- | --- | --- |
| flutter-notes | 16/19 | 77 | 7/2/1 | 0.814 | 0.938 |
| react-shop | 12/17 | 79 | 7/3/0 | 0.763 | 1.0 |
| express-orders | 14/17 | 64 | 8/2/0 | 0.869 | 1.0 |
| flutter-fitness (holdout) | 12/16 | 70 | 4/5/1 | 0.503 | 0.917 |
| nextjs-blog (holdout) | 11/17 | 52 | 6/4/0 | 0.685 | 1.0 |
| fastapi-tickets (holdout) | 11/15 | 40 | 8/2/0 | 0.855 | 1.0 |

- Fixtures: recall 0.792 (42/53), estimated precision 0.811 strict, 0.978 lenient.
- Holdouts: recall 0.708 (34/48), estimated precision 0.648 strict, 0.964 lenient.
- All: recall 0.752 (76/101), estimated precision 0.74 strict, 0.972 lenient.

Precision is an estimate: a seeded random sample of 10 unmatched findings per app (60 of 274) judged by haiku adjudicators, then extrapolated per app. Strict counts only meaningful violations; lenient also counts technically arguable, low-value findings. The sample was 40 valid, 18 low value, 2 false. Under the sufficiency policy the strict figure applies, so noise from low-value findings is the main precision problem. The sample is small, the adjudicator is a light model and no human reviewed it. The 90% recall and precision targets are not met. No listed near-miss was flagged. Critical-severity detection was not measured separately. Round 3 used earlier expected sets and is not strictly comparable. Batch cost where reported: about 93k to 316k tokens and 148 to 330 seconds.

## Round history

| Round | Recall | Adjusted precision | Judged false positives | Valid unseeded | Notes |
| --- | --- | --- | --- | --- | --- |
| 2 (before instruction and applicability fixes) | 0.584 (45/77) | 0.8 | 26 | 59 | frozen results in registries/evaluation-round2.json |
| 3 (current) | 0.688 (53/77) | 0.857 | 18 | 55 | after refining 38 rule instructions, infrastructure/CI/database detection and wrapper tracing |

Round-to-round differences also reflect model variance (single runs, agents choose which topics to open), so small changes are not evidence of improvement or regression.
