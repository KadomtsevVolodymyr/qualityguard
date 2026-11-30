---
name: ux-flows-states
description: "Audits user flows and states: loading, empty, error and offline states, destructive actions, interrupted flows and lifecycle restoration. Use when reviewing everyday journeys and recovery behavior."
compatibility: Read-only audit. Static analysis of source files; optional runtime checks in a local test environment.
metadata:
  version: 0.2.0
  rules: UX-STA-001 UX-STA-002 UX-STA-003 UX-STA-004 UX-STA-005 UX-STA-006 UX-STA-007 UX-STA-008 UX-STA-009 UX-STA-010 UX-TXT-007 UX-INT-014 CNS-ERR-001 MSG-CLR-001 UX-OFF-001 UX-OFF-002 UX-OFF-003 UX-OFF-004 UX-OFF-005 UX-OFF-006 UX-OFF-007 UX-OFF-008 INT-BGU-001 UX-DST-001 UX-DST-002 UX-DST-003 UX-DST-004 UX-DST-005 UX-DST-006 UX-DST-007 UX-DST-008 UX-UNS-001 UX-UNS-002 UX-UNS-003 UX-UNS-004 UX-UNS-005 UX-INT-010 UX-INT-011 UX-INT-016 CNS-DST-001 FLW-CMP-001 FLW-CMP-002 FLW-CMP-003 FLW-CMP-004 FLW-CMP-005 FLW-CMP-006 FLW-CMP-007 FLW-CMP-008 FLW-CMP-009 FLW-CMP-010 UX-INT-006 UX-INT-012 CNS-TRM-001 CNS-BTN-001 LCY-RST-001 LCY-RST-002 LCY-RST-003 LCY-RST-004 LCY-RST-005 LCY-RST-006 LCY-RST-007 LCY-RST-008 LCY-RST-009 LCY-RST-010 INT-RET-001 INT-TZN-001 INT-LPM-001
---

# ux flows states

## Purpose
Audits user flows and states: loading, empty, error and offline states, destructive actions, interrupted flows and lifecycle restoration.

## Scope
Only code, configuration and flows that already exist in the project. Do not add features, screens or dependencies to satisfy a rule.

## Applicability
Load only the topics relevant to the detected project. Each rule has `requires` capabilities and agent conditions; a rule whose capability is absent is NOT_APPLICABLE. Do not treat an installed dependency as proof that a feature is active.

Topics:
- `ux-async-states` (14 rules): async screen states: loading, empty, error, success and retry behavior for screens that fetch or submit data. Rules: `references/rules-ux-async-states.md`
- `ux-offline-experience` (9 rules): offline and poor-connectivity states in apps that use the network. Rules: `references/rules-ux-offline-experience.md`
- `ux-destructive-actions` (17 rules): confirmation, undo and data-loss protection for destructive and irreversible actions. Protection against losing user input when leaving edit, compose and form screens. Rules: `references/rules-ux-destructive-actions.md`
- `ux-flow-completeness` (14 rules): completeness of user flows and absence of non-functional controls. Rules: `references/rules-ux-flow-completeness.md`
- `app-lifecycle-state` (13 rules): app lifecycle, interruption handling, state restoration and preserved UI state. Rules: `references/rules-app-lifecycle-state.md`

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
- references/rules-ux-async-states.md (14 rules): async screen states: loading, empty, error, success and retry behavior for screens that fetch or submit data
- references/rules-ux-offline-experience.md (9 rules): offline and poor-connectivity states in apps that use the network
- references/rules-ux-destructive-actions.md (17 rules): confirmation, undo and data-loss protection for destructive and irreversible actions. Protection against losing user input when leaving edit, compose and form screens
- references/rules-ux-flow-completeness.md (14 rules): completeness of user flows and absence of non-functional controls
- references/rules-app-lifecycle-state.md (13 rules): app lifecycle, interruption handling, state restoration and preserved UI state
<!-- qualityguard:references:end -->
