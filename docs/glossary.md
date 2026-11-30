# Glossary

**Accepted decision.** A recorded choice that a finding is not a defect. Two forms: `qualityguard accept` (stored in the history file, bound to the hash of the cited file) and `intentionalDecisions` in `project-context.yaml` (bound to an optional evidence file hash). The finding becomes ACCEPTED (or OPTIONAL with `--optional`) while the evidence is unchanged. Mandatory rules need approval evidence.

**Adapter.** A per-technology description in `adapters/<name>/`: detection hints, guidance for agents, and which validators are attached. Executable when at least one validator applies, otherwise documentation-only.

**Agent conditions.** Statements on a rule (`agentConditions`) that an agent must confirm before the rule applies. While present the engine reports NEEDS_MANUAL_REVIEW.

**Audit block.** The `audit` section of a rule: mode, where to look, procedure, valid equivalents, fail and pass signals, runtime or manual evidence needs.

**Capability.** A detected feature of the project (for example `httpServer`, `purchases`), from regexes in `capabilities.ts`. Rules list the ones they `require`. Heuristic.

**Classification.** `mandatory` (backed by a binding policy such as Apple or Google), `conditional` (applies when a condition holds), `recommendation`, `optional`.

**Confidence.** `confirmed`, `high`, `medium`, `low`, `unknown`. It scales the score penalty (1, 1, 0.7, 0.4, 0.3). AI-assisted findings carry `high`, `medium` or `low`, never `confirmed`; a downgraded finding carries `low`.

**Depth.** Audit scope mode: `quick`, `standard`, `deep`, `release`, `incremental`. See `docs/configuration.md`.

**Efficiency block.** Measured timings, file reads, cache hits and rule counts for a run, plus tokens, AI time and cost only when supplied via `--usage-file`.

**Exception.** A time-limited, owned, justified suppression in the config. The finding stays visible but does not affect score or exit code.

**Finding.** One instance of a FAIL (or ACCEPTED or OPTIONAL) with rule, location, expected and observed behavior, evidence, severity, confidence and recommendation.

**Fingerprint.** A 16 hex character hash of rule ID, file and normalized observation (line-independent). Duplicates in one run get a `.2`, `.3` suffix. Used for history, decisions and fixes.

**Fixer.** Deterministic code that proposes a line edit for a finding of one rule.

**Golden / snapshot.** Stored expected output (images or serialized data) compared by tests. Changes to them are guarded by the test-integrity rules.

**History.** The per-project audit memory file in the reports directory (last 20 audits and all decisions).

**Integration.** Installation of the skills and an instruction snippet into an agent's repository layout, recorded in `.qualityguard/integrations/<agent>.json`.

**Measured vs AI-assisted.** Measured values come from code (counts, timings, run results). AI-assisted values are an agent's assessment with machine-verified evidence locations.

**Mutation testing.** Running the test suite against small deliberate code changes in a temporary copy. A survived mutant is a signal, not proof (it can be an equivalent mutant).

**Policy (`policies/`).** Markdown instructions for agents: evidence, quality sufficiency, modification, test integrity, change budget, cost-benefit, cross-skill coordination, regression prevention, definition of done, audit memory, business context.

**Policy source.** A registered external document (`registries/sources`). Apple and Google sources are tracked for freshness and human review.

**Profile.** A named rule selection (prefixes, rule IDs, platforms, technologies), built in or defined in the config.

**Remediation risk (`fixRisk`).** `trivial`, `low`, `moderate`, `high`, `critical`: how risky an automated fix is. `fix --max-risk` caps it.

**Result states.**

| State | Meaning |
| --- | --- |
| PASS | Rule checked and satisfied (by a validator: no violation found statically; by an agent or runtime check: as reported) |
| FAIL | Confirmed violation with evidence |
| NOT_APPLICABLE | Technology, platform or required capability absent |
| NOT_CHECKED | Not run: rule not active, time budget exhausted, or no validator and no audit instructions |
| UNVERIFIED | Evidence insufficient or failed verification; never counts as success |
| NEEDS_AI_REVIEW | An agent must audit it (instructions exist) |
| NEEDS_RUNTIME_TEST | Cannot be established by reading code, or a runtime check was blocked, partial or failed |
| NEEDS_MANUAL_REVIEW | A person must supply evidence (console, account, store metadata), or agent conditions are unconfirmed |
| ACCEPTED | Valid alternative or intentional implementation; no score effect |
| OPTIONAL | Useful but non-essential; hidden by default; no score effect |
| BLOCKED | A runtime check could not run (used for runtime results) |
| ERROR | A validator threw |

**Rule.** One atomic, versioned requirement in `rules/`, with ID `PREFIX-GROUP-NNN`.

**Score.** 100 minus weighted penalties of open findings, with ceilings of 49 (critical) and 79 (high). Says nothing about unverified rules.

**Severity.** `critical`, `high`, `medium`, `low`, `informational`. Calibrated by the Sufficiency Policy.

**Skill.** A directory in the Agent Skills format that instructs an agent how to audit a group of rules. 23 exist, each split into topics.

**Static validator.** Deterministic code attached to one rule that inspects source files. Parsing kind: `ast`, `structured` or `pattern`.

**Sufficiency Policy.** `policies/quality-sufficiency-policy.md`: aim for sufficient production quality, not theoretical perfection; report only meaningful evidenced defects; different is not incorrect.

**Test integrity.** The guarantee that tests, goldens and snapshots are not weakened to make a check pass. Enforced by TQA-INT rules, a diff analysis, and by remediation tooling never editing test artifacts.

**Topic.** A subset of a skill's rules (`topics.yaml`) that an agent loads together; generates `references/rules-<topic>.md`.

**Volatile rule.** A rule with a prefix whose cached results expire after 24 hours instead of 7 days: SEC, SUP, AUT, ATZ, SES, PRV, APL, GPL, PAY, SUB.
