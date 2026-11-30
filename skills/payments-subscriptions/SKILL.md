---
name: payments-subscriptions
description: "Audits purchases, subscriptions and payment webhooks: purchase flow states, restore, server-side entitlement verification and disclosure. Use only when a project sells digital or physical goods. Fixes require approval."
compatibility: Read-only audit. Static analysis of source files; optional runtime checks in a local test environment.
metadata:
  version: 0.2.0
  rules: PAY-PUR-001 PAY-PUR-002 PAY-PUR-003 PAY-PUR-004 PAY-PUR-005 PAY-PUR-006 PAY-PUR-007 PAY-PUR-008 PAY-PUR-009 PAY-PUR-010 UX-TXT-001 TPS-RES-002 PAY-WHK-001 PAY-WHK-002 PAY-WHK-003 PAY-WHK-004 PAY-WHK-005 PAY-WHK-006 PAY-WHK-007 PAY-WHK-008 PAY-WHK-009 PAY-WHK-010 SUB-ENT-001 SUB-ENT-002 SUB-ENT-003 SUB-ENT-004 SUB-ENT-005 SUB-ENT-006 SUB-ENT-007 SUB-ENT-008 SUB-ENT-009 SUB-ENT-010 SUB-ENT-011 UX-TXT-002 UX-TXT-003
---

# payments subscriptions

## Purpose
Audits purchases, subscriptions and payment webhooks: purchase flow states, restore, server-side entitlement verification and disclosure.

## Scope
Only code, configuration and flows that already exist in the project. Do not add features, screens or dependencies to satisfy a rule.

## Applicability
Load only the topics relevant to the detected project. Each rule has `requires` capabilities and agent conditions; a rule whose capability is absent is NOT_APPLICABLE. Do not treat an installed dependency as proof that a feature is active.

Topics:
- `pay-purchase-flow` (12 rules): in-app purchase flow in mobile and web projects against the linked QualityGuard rules. Rules: `references/rules-pay-purchase-flow.md`
- `pay-webhooks-server-verification` (10 rules): payment webhooks and server verification in mobile and web projects against the linked QualityGuard rules. Rules: `references/rules-pay-webhooks-server-verification.md`
- `sub-entitlements-disclosure` (13 rules): subscription entitlements and disclosure in mobile and web projects against the linked QualityGuard rules. Rules: `references/rules-sub-entitlements-disclosure.md`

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
- references/rules-pay-purchase-flow.md (12 rules): in-app purchase flow in mobile and web projects against the linked QualityGuard rules
- references/rules-pay-webhooks-server-verification.md (10 rules): payment webhooks and server verification in mobile and web projects against the linked QualityGuard rules
- references/rules-sub-entitlements-disclosure.md (13 rules): subscription entitlements and disclosure in mobile and web projects against the linked QualityGuard rules
<!-- qualityguard:references:end -->
