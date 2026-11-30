---
name: ux-interaction-navigation
description: Audits gestures, touch interaction, back and navigation behavior and deep link handling. Use when reviewing navigation structure, back handling or touch conflicts.
compatibility: Read-only audit. Static analysis of source files; optional runtime checks in a local test environment.
metadata:
  version: 0.2.0
  rules: UX-GST-001 UX-GST-002 UX-GST-003 UX-GST-004 UX-GST-005 UX-GST-006 UX-GST-007 UX-GST-008 UX-INT-001 UX-INT-013 UX-INT-015 NAV-BCK-001 NAV-BCK-002 NAV-BCK-003 NAV-BCK-004 NAV-BCK-005 NAV-BCK-006 NAV-BCK-007 NAV-BCK-008 NAV-BCK-009 NAV-STR-001 NAV-STR-002 NAV-STR-003 NAV-STR-004 NAV-STR-005 NAV-STR-006 NAV-STR-007 NAV-STR-008 NAV-STR-009 DLK-LNK-001 DLK-LNK-002 DLK-LNK-003 DLK-LNK-004 DLK-LNK-005 DLK-LNK-006 DLK-LNK-007 DLK-LNK-008 DLK-LNK-009 DLK-LNK-010
---

# ux interaction navigation

## Purpose
Audits gestures, touch interaction, back and navigation behavior and deep link handling.

## Scope
Only code, configuration and flows that already exist in the project. Do not add features, screens or dependencies to satisfy a rule.

## Applicability
Load only the topics relevant to the detected project. Each rule has `requires` capabilities and agent conditions; a rule whose capability is absent is NOT_APPLICABLE. Do not treat an installed dependency as proof that a feature is active.

Topics:
- `ux-gestures-touch` (11 rules): gesture alternatives, conflicts and touch feedback. Rules: `references/rules-ux-gestures-touch.md`
- `nav-back-navigation` (9 rules): back behavior across Android back and predictive back, iOS swipe-back and browser history. Rules: `references/rules-nav-back-navigation.md`
- `nav-structure` (9 rules): navigation structure, deep links, tab behavior and dead-end prevention. Rules: `references/rules-nav-structure.md`
- `dlk-deep-link-handling` (10 rules): deep link handling in mobile and web projects against the linked QualityGuard rules. Rules: `references/rules-dlk-deep-link-handling.md`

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
- references/rules-ux-gestures-touch.md (11 rules): gesture alternatives, conflicts and touch feedback
- references/rules-nav-back-navigation.md (9 rules): back behavior across Android back and predictive back, iOS swipe-back and browser history
- references/rules-nav-structure.md (9 rules): navigation structure, deep links, tab behavior and dead-end prevention
- references/rules-dlk-deep-link-handling.md (10 rules): deep link handling in mobile and web projects against the linked QualityGuard rules
<!-- qualityguard:references:end -->
