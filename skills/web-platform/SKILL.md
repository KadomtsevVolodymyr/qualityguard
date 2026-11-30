---
name: web-platform
description: "Audits web platform quality: SSR and hydration, routing, CSP, PWA, SEO metadata and error pages. Use for React, Next.js, Vue, Angular, Svelte and plain web projects."
compatibility: Read-only audit. Static analysis of source files; optional runtime checks in a local test environment.
metadata:
  version: 0.2.0
  rules: WEB-SSR-001 WEB-SSR-002 WEB-SSR-003 WEB-SSR-004 WEB-SSR-005 WEB-SSR-006 WEB-SSR-007 WEB-SSR-008 WEB-SSR-009 WEB-SSR-010 WEB-SEC-001 WEB-SEC-002 WEB-SEC-003 WEB-SEC-004 WEB-SEC-005 WEB-SEC-006 WEB-SEC-007 WEB-SEC-008 WEB-SEC-009 WEB-SEC-010 WEB-SEC-011 TPS-RES-006
---

# web platform

## Purpose
Audits web platform quality: SSR and hydration, routing, CSP, PWA, SEO metadata and error pages.

## Scope
Only code, configuration and flows that already exist in the project. Do not add features, screens or dependencies to satisfy a rule.

## Applicability
Load only the topics relevant to the detected project. Each rule has `requires` capabilities and agent conditions; a rule whose capability is absent is NOT_APPLICABLE. Do not treat an installed dependency as proof that a feature is active.

Topics:
- `web-ssr-hydration-routing` (10 rules): ssr, hydration and routing in mobile and web projects against the linked QualityGuard rules. Rules: `references/rules-web-ssr-hydration-routing.md`
- `web-csp-pwa-seo-errors` (12 rules): csp, pwa, seo and error pages in mobile and web projects against the linked QualityGuard rules. Rules: `references/rules-web-csp-pwa-seo-errors.md`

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
- references/rules-web-ssr-hydration-routing.md (10 rules): ssr, hydration and routing in mobile and web projects against the linked QualityGuard rules
- references/rules-web-csp-pwa-seo-errors.md (12 rules): csp, pwa, seo and error pages in mobile and web projects against the linked QualityGuard rules
<!-- qualityguard:references:end -->
