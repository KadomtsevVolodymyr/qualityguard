---
name: data-storage-integrity
description: "Audits local storage and data integrity: persisted state, validation, consistency and recovery. Use when a project persists user data on device or in application stores."
compatibility: Read-only audit. Static analysis of source files; optional runtime checks in a local test environment.
metadata:
  version: 0.2.0
  rules: STO-LOC-001 STO-LOC-002 STO-LOC-003 STO-LOC-004 STO-LOC-005 STO-LOC-006 STO-LOC-008 STO-LOC-009 STO-LOC-010 UPD-MIG-001 UPD-PST-001 UPD-ENM-001 DAT-INT-001 DAT-INT-002 DAT-INT-003 DAT-INT-004 DAT-INT-005 DAT-INT-006 DAT-INT-007 DAT-INT-008 DAT-INT-009 DAT-INT-010 DLC-SYN-001 DLC-SYN-002 DLC-BKP-001
---

# data storage integrity

## Purpose
Audits local storage and data integrity: persisted state, validation, consistency and recovery.

## Scope
Only code, configuration and flows that already exist in the project. Do not add features, screens or dependencies to satisfy a rule.

## Applicability
Load only the topics relevant to the detected project. Each rule has `requires` capabilities and agent conditions; a rule whose capability is absent is NOT_APPLICABLE. Do not treat an installed dependency as proof that a feature is active.

Topics:
- `data-local-storage` (12 rules): local storage in mobile and web projects against the linked QualityGuard rules. Rules: `references/rules-data-local-storage.md`
- `data-integrity-checks` (13 rules): data integrity checks in mobile and web projects against the linked QualityGuard rules. Rules: `references/rules-data-integrity-checks.md`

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
- references/rules-data-local-storage.md (12 rules): local storage in mobile and web projects against the linked QualityGuard rules
- references/rules-data-integrity-checks.md (13 rules): data integrity checks in mobile and web projects against the linked QualityGuard rules
<!-- qualityguard:references:end -->
