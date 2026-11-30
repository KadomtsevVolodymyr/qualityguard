---
name: privacy-data-protection
description: "Audits privacy: data minimization, consent and tracking, PII in logs, retention and deletion. Use when an app or service collects, stores or transmits personal data."
compatibility: Read-only audit. Static analysis of source files; optional runtime checks in a local test environment.
metadata:
  version: 0.2.0
  rules: PRV-CNS-001 PRV-CNS-002 PRV-CNS-003 PRV-CNS-004 PRV-CNS-005 PRV-CNS-006 PRV-CNS-007 PRV-MIN-001 PRV-MIN-002 PRV-MIN-003 PRV-MIN-004 PRV-MIN-005 PRV-MIN-006 PRV-LOG-001 PRV-LOG-002 PRV-LOG-003 PRV-LOG-004 PRV-LOG-005 PRV-LOG-006 PRV-LOG-007 PRV-RTN-001 PRV-RTN-002 PRV-RTN-003 PRV-RTN-004 PRV-RTN-005 PRV-RTN-006 DLC-EXP-001
---

# privacy data protection

## Purpose
Audits privacy: data minimization, consent and tracking, PII in logs, retention and deletion.

## Scope
Only code, configuration and flows that already exist in the project. Do not add features, screens or dependencies to satisfy a rule.

## Applicability
Load only the topics relevant to the detected project. Each rule has `requires` capabilities and agent conditions; a rule whose capability is absent is NOT_APPLICABLE. Do not treat an installed dependency as proof that a feature is active.

Topics:
- `privacy-consent-and-tracking` (7 rules): consent and tracking: SDK initialisation order, withdrawal, consent records, ATT, permission prompts, SDK inventory and marketing opt-in. Rules: `references/rules-privacy-consent-and-tracking.md`
- `privacy-data-minimization` (6 rules): data minimisation: necessity of collected fields, optional fields, third-party payloads, sensitive categories, pseudonymisation and child data. Rules: `references/rules-privacy-data-minimization.md`
- `privacy-pii-leakage-logging` (7 rules): personal data leakage through logs, crash reports, URLs, session replay, push payloads, server storage and admin tools. Rules: `references/rules-privacy-pii-leakage-logging.md`
- `privacy-user-data-lifecycle` (7 rules): data lifecycle: in-app account deletion, cross-system erasure, retention schedules, export, backups and subscription handling on deletion. Rules: `references/rules-privacy-user-data-lifecycle.md`

## Audit workflow
1. Open `references/audit-protocol.md` once, then only the topic rule files that apply (the plan from `qualityguard plan` names them).
2. For each rule follow its discover list and procedure; check valid equivalents and shared wrappers before reporting a missing behavior.
3. Record PASS, FAIL, ACCEPTED, NOT_APPLICABLE, UNVERIFIED, NEEDS_RUNTIME_TEST or NEEDS_MANUAL_REVIEW per rule.

## Evidence requirements
Every FAIL cites file, 1-based line and a verbatim quote. Runtime-only behavior is NEEDS_RUNTIME_TEST with the reproduction steps from the rule. Never invent evidence.

## False positives
Behavior provided by shared components, framework defaults, platform controls or an intentional product decision. Apply the quality sufficiency policy: report only meaningful, proportionate deficiencies.

## Remediation constraints
Smallest change that satisfies the acceptance criteria. Preserve business logic, navigation, design system, API contracts, schemas, authentication and payment behavior. No new dependencies. Never edit tests, goldens or snapshots to make checks pass.

## Acceptance criteria
The acceptance criteria of each touched rule hold, behavior outside the finding is unchanged, and the finding re-checks as resolved.

## Output format
JSON findings per `references/finding-format.md`.

<!-- qualityguard:references:begin -->
## References
Open only what the audit plan names.
- references/audit-protocol.md: how to audit and prove findings.
- references/finding-format.md: required JSON output.
- references/rules-privacy-consent-and-tracking.md (7 rules): consent and tracking: SDK initialisation order, withdrawal, consent records, ATT, permission prompts, SDK inventory and marketing opt-in
- references/rules-privacy-data-minimization.md (6 rules): data minimisation: necessity of collected fields, optional fields, third-party payloads, sensitive categories, pseudonymisation and child data
- references/rules-privacy-pii-leakage-logging.md (7 rules): personal data leakage through logs, crash reports, URLs, session replay, push payloads, server storage and admin tools
- references/rules-privacy-user-data-lifecycle.md (7 rules): data lifecycle: in-app account deletion, cross-system erasure, retention schedules, export, backups and subscription handling on deletion
<!-- qualityguard:references:end -->
