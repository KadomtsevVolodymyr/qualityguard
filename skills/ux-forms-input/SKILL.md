---
name: ux-forms-input
description: "Audits forms and text input behavior: keyboard dismissal and insets, keyboard types, autofill, validation feedback, duplicate submission and data preservation. Use when screens contain editable inputs."
compatibility: Read-only audit. Static analysis of source files; optional runtime checks in a local test environment.
metadata:
  version: 0.2.0
  rules: UX-INP-001 UX-INP-002 UX-INP-003 UX-INP-004 FRM-STR-001 FRM-STR-002 FRM-STR-003 FRM-STR-004 FRM-STR-005 FRM-STR-006 FRM-STR-007 FRM-STR-008 FRM-STR-009 FRM-VAL-001 FRM-VAL-002 FRM-VAL-003 FRM-VAL-004 FRM-VAL-005 FRM-VAL-006 FRM-VAL-007 FRM-VAL-008 FRM-VAL-009 FRM-VAL-010 UX-TXT-005 UX-INP-006 UX-INP-007 UX-INP-008 UX-INP-009 UX-INP-010 UX-INP-011 UX-TXT-013 UX-INT-002 UX-INT-009
---

# ux forms input

## Purpose
Audits forms and text input behavior: keyboard dismissal and insets, keyboard types, autofill, validation feedback, duplicate submission and data preservation.

## Scope
Only code, configuration and flows that already exist in the project. Do not add features, screens or dependencies to satisfy a rule.

## Applicability
Load only the topics relevant to the detected project. Each rule has `requires` capabilities and agent conditions; a rule whose capability is absent is NOT_APPLICABLE. Do not treat an installed dependency as proof that a feature is active.

Topics:
- `ux-keyboard-experience` (4 rules): keyboard and text-input behavior in mobile and web apps, such as keyboard dismissal, keyboard-safe layouts, keyboard types and duplicate submission. Rules: `references/rules-ux-keyboard-experience.md`
- `ux-form-structure` (9 rules): form construction: labels, input types, autofill and multi-step progress. Rules: `references/rules-ux-form-structure.md`
- `ux-form-validation` (11 rules): form validation timing, messaging and error recovery. Rules: `references/rules-ux-form-validation.md`
- `ux-input-ergonomics` (9 rules): additional text-input ergonomics beyond keyboard dismissal. Rules: `references/rules-ux-input-ergonomics.md`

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
- references/rules-ux-keyboard-experience.md (4 rules): keyboard and text-input behavior in mobile and web apps, such as keyboard dismissal, keyboard-safe layouts, keyboard types and duplicate submission
- references/rules-ux-form-structure.md (9 rules): form construction: labels, input types, autofill and multi-step progress
- references/rules-ux-form-validation.md (11 rules): form validation timing, messaging and error recovery
- references/rules-ux-input-ergonomics.md (9 rules): additional text-input ergonomics beyond keyboard dismissal
<!-- qualityguard:references:end -->
