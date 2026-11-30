---
name: performance-memory
description: "Audits performance and resource handling: rendering and main-thread work, web vitals and bundle size, disposal of listeners, controllers and timers. Use when reviewing slowness, jank or leaks."
compatibility: Read-only audit. Static analysis of source files; optional runtime checks in a local test environment.
metadata:
  version: 0.2.0
  rules: PRF-RND-001 PRF-RND-002 PRF-RND-003 PRF-RND-004 PRF-RND-005 PRF-RND-006 PRF-RND-007 PRF-RND-008 PRF-RND-009 PRF-RND-010 PRF-WEB-001 PRF-WEB-002 PRF-WEB-003 PRF-WEB-004 PRF-WEB-005 PRF-WEB-006 PRF-WEB-007 PRF-WEB-008 PRF-WEB-009 PRF-WEB-010 MEM-LCY-001 MEM-LCY-002 MEM-LCY-003 MEM-LCY-004 MEM-LCY-005 MEM-LCY-006 MEM-LCY-007 MEM-LCY-008 MEM-LCY-009 MEM-LCY-010
---

# performance memory

## Purpose
Audits performance and resource handling: rendering and main-thread work, web vitals and bundle size, disposal of listeners, controllers and timers.

## Scope
Only code, configuration and flows that already exist in the project. Do not add features, screens or dependencies to satisfy a rule.

## Applicability
Load only the topics relevant to the detected project. Each rule has `requires` capabilities and agent conditions; a rule whose capability is absent is NOT_APPLICABLE. Do not treat an installed dependency as proof that a feature is active.

Topics:
- `perf-rendering-main-thread` (10 rules): rendering and main-thread performance in mobile and web projects against the linked QualityGuard rules. Rules: `references/rules-perf-rendering-main-thread.md`
- `perf-web-vitals-bundle` (10 rules): web vitals, bundle size and images in mobile and web projects against the linked QualityGuard rules. Rules: `references/rules-perf-web-vitals-bundle.md`
- `mem-disposal-leaks` (10 rules): disposal and memory leaks in mobile and web projects against the linked QualityGuard rules. Rules: `references/rules-mem-disposal-leaks.md`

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
- references/rules-perf-rendering-main-thread.md (10 rules): rendering and main-thread performance in mobile and web projects against the linked QualityGuard rules
- references/rules-perf-web-vitals-bundle.md (10 rules): web vitals, bundle size and images in mobile and web projects against the linked QualityGuard rules
- references/rules-mem-disposal-leaks.md (10 rules): disposal and memory leaks in mobile and web projects against the linked QualityGuard rules
<!-- qualityguard:references:end -->
