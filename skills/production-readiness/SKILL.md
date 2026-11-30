---
name: production-readiness
description: "Audits production readiness: observability, debug leftovers, environment separation, release management and rollback. Use before a release or when reviewing operational maturity."
compatibility: Read-only audit. Static analysis of source files; optional runtime checks in a local test environment.
metadata:
  version: 0.2.0
  rules: OBS-LOG-001 OBS-LOG-002 OBS-LOG-003 OBS-LOG-004 OBS-LOG-005 OBS-TRC-001 OBS-TRC-002 OBS-MET-001 OBS-MET-002 OBS-HLT-001 OBS-HLT-002 OBS-SHD-001 OBS-SHD-002 OBS-ALR-001 OBS-ERR-001 TPS-RES-001 CST-EVQ-001 OBS-DBG-001 OBS-FFL-001 OBS-CRS-001 PRD-DBG-001 PRD-DBG-002 PRD-ENV-001 PRD-ENV-002 PRD-ENV-003 PRD-CRS-001 PRD-LIC-001 PRD-INT-001 PRD-VUL-001 PRD-SBM-001 HYG-DED-001 HYG-SDK-001 HYG-STB-001 HYG-CMT-001 REL-VER-001 REL-VER-002 REL-RBK-001 REL-RBK-002 REL-CHG-001 REL-STG-001 REL-TAG-001 REL-FLG-001 REL-SMK-001 REL-ART-001 REL-API-001 TST-SMK-001 CI-GHA-007 UPD-CFG-001
---

# production readiness

## Purpose
Audits production readiness: observability, debug leftovers, environment separation, release management and rollback.

## Scope
Only code, configuration and flows that already exist in the project. Do not add features, screens or dependencies to satisfy a rule.

## Applicability
Load only the topics relevant to the detected project. Each rule has `requires` capabilities and agent conditions; a rule whose capability is absent is NOT_APPLICABLE. Do not treat an installed dependency as proof that a feature is active.

Topics:
- `observability-readiness` (20 rules): structured logging, redaction, tracing, metrics, health endpoints, shutdown and alerting. Rules: `references/rules-observability-readiness.md`
- `production-readiness` (14 rules): debug flags, exposed diagnostics, environment separation, crash reporting and dependency integrity before release. Rules: `references/rules-production-readiness.md`
- `release-management` (14 rules): version consistency, rollback plans, staged rollout, kill switches and release notes. Rules: `references/rules-release-management.md`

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
- references/rules-observability-readiness.md (20 rules): structured logging, redaction, tracing, metrics, health endpoints, shutdown and alerting
- references/rules-production-readiness.md (14 rules): debug flags, exposed diagnostics, environment separation, crash reporting and dependency integrity before release
- references/rules-release-management.md (14 rules): version consistency, rollback plans, staged rollout, kill switches and release notes
<!-- qualityguard:references:end -->
