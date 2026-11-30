---
name: mobile-platform-quality
description: "Audits mobile platform behavior: runtime permissions, process death, release configuration, manifests, push notification lifecycle and routing. Use for Flutter, React Native, iOS and Android projects."
compatibility: Read-only audit. Static analysis of source files; optional runtime checks in a local test environment.
metadata:
  version: 0.2.0
  rules: MOB-PLT-001 MOB-PLT-002 MOB-PLT-003 MOB-PLT-004 MOB-PLT-005 MOB-PLT-006 MOB-PLT-007 MOB-PLT-008 MOB-PLT-009 MOB-PLT-010 CNS-PRM-001 MOB-REL-001 MOB-REL-002 MOB-REL-003 MOB-REL-004 MOB-REL-005 MOB-REL-006 MOB-REL-007 MOB-REL-008 MOB-REL-009 MOB-REL-010 MOB-REL-011 NTF-PRM-001 NTF-PRM-002 NTF-PRM-003 NTF-PRM-004 NTF-PRM-005 NTF-PRM-006 NTF-PRM-007 NTF-PRM-008 NTF-PRM-009 NTF-PRM-010 TPS-RES-005 NTF-RTG-001 NTF-RTG-002 NTF-RTG-003 NTF-RTG-004 NTF-RTG-005 NTF-RTG-006 NTF-RTG-007 NTF-RTG-008
---

# mobile platform quality

## Purpose
Audits mobile platform behavior: runtime permissions, process death, release configuration, manifests, push notification lifecycle and routing.

## Scope
Only code, configuration and flows that already exist in the project. Do not add features, screens or dependencies to satisfy a rule.

## Applicability
Load only the topics relevant to the detected project. Each rule has `requires` capabilities and agent conditions; a rule whose capability is absent is NOT_APPLICABLE. Do not treat an installed dependency as proof that a feature is active.

Topics:
- `mob-permissions-process-death` (11 rules): permissions lifecycle and process death in mobile and web projects against the linked QualityGuard rules. Rules: `references/rules-mob-permissions-process-death.md`
- `mob-release-config-manifests` (11 rules): release configuration and manifests in mobile and web projects against the linked QualityGuard rules. Rules: `references/rules-mob-release-config-manifests.md`
- `ntf-permission-token-lifecycle` (11 rules): notification permission and token lifecycle in mobile and web projects against the linked QualityGuard rules. Rules: `references/rules-ntf-permission-token-lifecycle.md`
- `ntf-routing-app-states` (8 rules): notification routing across app states in mobile and web projects against the linked QualityGuard rules. Rules: `references/rules-ntf-routing-app-states.md`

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
- references/rules-mob-permissions-process-death.md (11 rules): permissions lifecycle and process death in mobile and web projects against the linked QualityGuard rules
- references/rules-mob-release-config-manifests.md (11 rules): release configuration and manifests in mobile and web projects against the linked QualityGuard rules
- references/rules-ntf-permission-token-lifecycle.md (11 rules): notification permission and token lifecycle in mobile and web projects against the linked QualityGuard rules
- references/rules-ntf-routing-app-states.md (8 rules): notification routing across app states in mobile and web projects against the linked QualityGuard rules
<!-- qualityguard:references:end -->
