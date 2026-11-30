# Remediation

QualityGuard audits never change the audited project. Remediation is a separate, opt-in step with two parts: a deterministic `fix` command for the few rules that have a fixer, and agent-ready task files for everything else.

## Deterministic fixes (`fix`)

```bash
qualityguard fix <path>                         # dry run: decisions and diffs only
qualityguard fix <path> --rule MEM-LCY-001      # one rule
qualityguard fix <path> --max-risk moderate     # raise the risk cap (default low)
qualityguard fix <path> --apply --approve       # write the changes
```

`fix` runs an audit and plans each open FAIL finding (those without a config exception). Each finding gets one decision, printed as `RULE<TAB>decision<TAB>reason`:

| Decision | Meaning |
| --- | --- |
| `propose` | A fixer produced a change; the diff is printed |
| `excluded` | Rule filtered by `--rule`, changed-file limit reached, or the proposal targets a test, golden or snapshot file |
| `advice-only` | The rule has `autofix: none`, or the fixer could not produce a safe change |
| `above-risk-limit` | The rule's `fixRisk` is higher than `--max-risk` |
| `needs-approval` | The rule has `remediation.requiresApproval` and `--approve` was not given |
| `no-fixer` | No deterministic fixer exists for the rule |

Fixers exist for six rules: UX-INP-001 (keyboard dismissal on scrollables), UX-INP-003 (keyboard type for email and phone fields), MEM-LCY-001 (dispose controllers), MEM-LCY-002 (cancel subscriptions), MEM-LCY-003 (cancel timers) and MEM-LCY-005 (mounted guard). All target Dart and Flutter code and edit single lines. For every other rule the recommendation is advice for a human or an agent.

### Approval and apply

`--apply` alone prints `--apply requires --approve; running as dry-run`. With both flags `fix`:

1. writes a change record `<path>/.qualityguard/changes/<id>.json` containing the previous content of every file and the hashes before and after;
2. edits the files (an edit aborts with an error if the target line no longer contains the expected text);
3. runs the test-integrity check against `HEAD` (when the path is a git repository). Any unjustified violation rolls the whole change back and exits 1;
4. re-audits the changed files incrementally and reports how many addressed findings are still present.

The project must not have unrelated unreviewed changes you care about: the integrity check diffs against `HEAD`, so uncommitted test edits you made yourself count as violations. Commit or stash first.

### Risk limits

`--max-risk` accepts `trivial`, `low` or `moderate` in the usage text (the planner would also accept `high` and `critical`; do not use them without review). Rules with `autofix: none` are never applied. Rules about authentication, payments, schemas, API contracts and security boundaries should be authored with `autofix: none` and `requiresApproval: true` (see `docs/AUTHORING_BRIEF.md`); the loader enforces approval for high-risk autofix.

### Rollback

```bash
qualityguard rollback <path> <path>/.qualityguard/changes/<id>.json
```

Each file is restored only if its current content still hashes to the post-fix value; files modified since are reported as `skipped (modified since)`. Rollback undoes QualityGuard's own changes only.

## Agent remediation bundle

Every audit writes, next to the HTML report:

- `remediation-plan.json` (`qualityguard-remediation-plan/1`): the prioritized task list, manual verification items, deferred tasks and constraints;
- `agent-remediation.md` and `agent-remediation.json`: one self-contained task per entry, ready to paste into an agent session.

Each task has: ID and priority (P0 to P3), rule, problem, evidence (file, line, detail), scope ("only these locations may change"), constraints (what must stay unchanged, regression risks), steps, acceptance criteria, verification, the test-integrity reminder, a stop-and-ask instruction, whether explicit human approval is required, and tasks to do first.

How the plan is built (`report-model.ts`):

- one task per rule with open findings; priority P0 for critical findings and for high or medium findings of mandatory rules, P1 high, P2 medium, P3 otherwise;
- conflicting recommendations are resolved by category precedence (store compliance, then security and privacy, then data integrity and payments, and so on) and the dropped ones are listed;
- low-impact findings with a moderate or higher fix risk, on non-mandatory and non-security rules, are deferred as not worth the cost;
- a change budget of 8 tasks and 15 files per round; P0 tasks always stay, the rest are deferred to the next round;
- rules needing manual evidence are listed separately with the evidence required.

Hand `agent-remediation.md` to an agent one task at a time. After each task, re-run the audit; the history marks a fixed finding as resolved and a returning one as a regression.

## Test integrity enforcement

Fixing code must never be done by weakening tests (`policies/test-integrity-policy.md`). It is enforced in several places:

- the fix planner excludes any proposal on a test, golden or snapshot path (test directories, `*_test.dart`, `*.test.*`, `*.spec.*`, `__snapshots__`, `*.snap`, `*.golden.png`, `goldens/` and similar);
- `fix --apply` rolls back when the integrity check finds unjustified violations;
- every agent task embeds the reminder not to edit, delete, skip, loosen or regenerate tests, goldens, snapshots or fixtures;
- `audit --pr` and `--depth release`, and `integrity check`, analyze the git diff (heuristically) for TQA-INT-001 to TQA-INT-008: deleted or removed tests, added skip or focus markers, removed or loosened assertions, expectations changed without production change, changed baselines, raised timeouts or added sleeps, lowered coverage thresholds, added coverage exclusions, weakened CI test gates, mocks added with production changes, and production code that branches on a test flag.

A violation can be marked justified through a justification file (reason and evidence per file); justified changes stay visible in the report. The analysis is heuristic and diff-based: it can miss weakening that does not match its patterns and can flag legitimate changes, which is what justifications are for.
