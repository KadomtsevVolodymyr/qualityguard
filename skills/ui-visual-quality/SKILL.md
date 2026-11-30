---
name: ui-visual-quality
description: "Audits visual robustness: layout overflow, text truncation, dynamic type, overlays, media, theming and localization. Use when reviewing screens for clipped or unreadable content and long-content behavior."
compatibility: Read-only audit. Static analysis of source files; optional runtime checks in a local test environment.
metadata:
  version: 0.2.0
  rules: UI-LAY-001 UI-LAY-002 UI-LAY-003 UI-LAY-004 UI-LAY-005 UI-LAY-006 UI-LAY-007 UI-LAY-008 UI-LAY-009 UI-LAY-010 UX-TXT-004 UX-TXT-006 UX-TXT-009 UX-TXT-010 UX-TXT-011 UI-TXT-002 UI-TXT-003 UX-INT-004 UX-INT-007 UX-INT-008 UI-MED-001 UI-MED-002 UI-MED-003 UI-MED-004 UI-MED-005 UI-MED-006 UI-MED-008 UI-MED-009 CST-IMG-001 UI-OVL-001 UI-OVL-002 UI-OVL-003 UI-OVL-004 UI-OVL-005 UI-OVL-006 UI-OVL-007 UI-OVL-008 UI-OVL-009 UI-TXT-001 UX-INT-005 MSG-CLR-002 MSG-CLR-003 UI-THM-001 UI-THM-002 UI-THM-003 UI-THM-004 UI-THM-005 UI-THM-006 UI-THM-007 UI-THM-008 UI-THM-009 UX-TXT-012 LOC-INT-002 LOC-INT-004 LOC-INT-007 LOC-INT-008 LOC-INT-009 LOC-INT-010 LOC-INT-011 UX-TXT-008 CNS-PRC-001 CNS-DTE-001 CNS-UNT-001
---

# ui visual quality

## Purpose
Audits visual robustness: layout overflow, text truncation, dynamic type, overlays, media, theming and localization.

## Scope
Only code, configuration and flows that already exist in the project. Do not add features, screens or dependencies to satisfy a rule.

## Applicability
Load only the topics relevant to the detected project. Each rule has `requires` capabilities and agent conditions; a rule whose capability is absent is NOT_APPLICABLE. Do not treat an installed dependency as proof that a feature is active.

Topics:
- `ui-layout-robustness` (20 rules): layout robustness: safe areas, overflow, dynamic type, orientation and responsive behavior. Rules: `references/rules-ui-layout-robustness.md`
- `ui-media-motion` (9 rules): image failure states, loading placeholders, animation and reduced motion. Rules: `references/rules-ui-media-motion.md`
- `ui-overlays-feedback` (13 rules): dialogs, bottom sheets, snackbars and transient feedback. Rules: `references/rules-ui-overlays-feedback.md`
- `ui-theming-localization` (10 rules): dark mode, RTL and localization behavior in apps that support them. Rules: `references/rules-ui-theming-localization.md`
- `loc-internationalization` (11 rules): localization and internationalization in mobile and web projects against the linked QualityGuard rules. Rules: `references/rules-loc-internationalization.md`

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
- references/rules-ui-layout-robustness.md (20 rules): layout robustness: safe areas, overflow, dynamic type, orientation and responsive behavior
- references/rules-ui-media-motion.md (9 rules): image failure states, loading placeholders, animation and reduced motion
- references/rules-ui-overlays-feedback.md (13 rules): dialogs, bottom sheets, snackbars and transient feedback
- references/rules-ui-theming-localization.md (10 rules): dark mode, RTL and localization behavior in apps that support them
- references/rules-loc-internationalization.md (11 rules): localization and internationalization in mobile and web projects against the linked QualityGuard rules
<!-- qualityguard:references:end -->
