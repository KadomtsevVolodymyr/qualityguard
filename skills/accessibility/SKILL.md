---
name: accessibility
description: "Audits accessibility: screen reader semantics, focus and keyboard operation, contrast, touch targets and reduced motion for mobile and web. Use when reviewing inclusive access to existing screens."
compatibility: Read-only audit. Static analysis of source files; optional runtime checks in a local test environment.
metadata:
  version: 0.2.0
  rules: ACC-FOC-001 ACC-FOC-002 ACC-FOC-003 ACC-FOC-004 ACC-FOC-005 ACC-FOC-006 ACC-FOC-007 ACC-FOC-008 ACC-FOC-009 UX-INT-003 ACC-SRD-001 ACC-SRD-002 ACC-SRD-003 ACC-SRD-004 ACC-SRD-005 ACC-SRD-006 ACC-SRD-007 ACC-SRD-008 ACC-SRD-009 ACC-SRD-010 ACC-TXT-004 ACC-TXT-005 ACC-VIS-001 ACC-VIS-002 ACC-VIS-003 ACC-VIS-004 ACC-VIS-005 ACC-VIS-006 ACC-VIS-007 ACC-VIS-008 ACC-VIS-009 ACC-TXT-001 ACC-TXT-002 ACC-TXT-003
---

# accessibility

## Purpose
Audits accessibility: screen reader semantics, focus and keyboard operation, contrast, touch targets and reduced motion for mobile and web.

## Scope
Only code, configuration and flows that already exist in the project. Do not add features, screens or dependencies to satisfy a rule.

## Applicability
Load only the topics relevant to the detected project. Each rule has `requires` capabilities and agent conditions; a rule whose capability is absent is NOT_APPLICABLE. Do not treat an installed dependency as proof that a feature is active.

Topics:
- `a11y-focus-input` (10 rules): focus management, keyboard access, switch control and alternative input. Rules: `references/rules-a11y-focus-input.md`
- `a11y-screen-reader` (12 rules): voiceOver and TalkBack support: names, roles, values, announcements and reading order. Rules: `references/rules-a11y-screen-reader.md`
- `a11y-visual-design` (12 rules): color contrast, color-independence, text resizing and visual accessibility settings. Rules: `references/rules-a11y-visual-design.md`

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
- references/rules-a11y-focus-input.md (10 rules): focus management, keyboard access, switch control and alternative input
- references/rules-a11y-screen-reader.md (12 rules): voiceOver and TalkBack support: names, roles, values, announcements and reading order
- references/rules-a11y-visual-design.md (12 rules): color contrast, color-independence, text resizing and visual accessibility settings
<!-- qualityguard:references:end -->
