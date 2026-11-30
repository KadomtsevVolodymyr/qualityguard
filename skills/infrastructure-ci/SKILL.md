---
name: infrastructure-ci
description: "Audits infrastructure and delivery: CI pipelines, GitHub Actions security, container images, Kubernetes workloads and cloud least privilege. Use when a repository contains pipeline or infrastructure definitions."
compatibility: Read-only audit. Static analysis of source files; optional runtime checks in a local test environment.
metadata:
  version: 0.2.0
  rules: CI-GLB-001 CI-GLB-002 CI-GLB-003 CI-PIP-001 CI-PIP-002 CI-PIP-003 CI-PIP-004 CI-PIP-005 REL-TAG-001 CI-GHA-001 CI-GHA-002 CI-GHA-003 CI-GHA-004 CI-GHA-005 CI-GHA-006 CI-GHA-007 CI-GHA-008 INF-DOC-001 INF-DOC-002 INF-DOC-003 INF-DOC-004 INF-DOC-005 INF-DOC-006 INF-KUB-001 INF-KUB-002 INF-KUB-003 INF-KUB-004 INF-KUB-005 INF-KUB-006 INF-KUB-007 INF-KUB-008 INF-KUB-009 OBS-HLT-001 OBS-SHD-001 INF-IAC-001 INF-IAC-002 INF-IAC-003 INF-IAC-004 PRD-ENV-002
---

# infrastructure ci

## Purpose
Audits infrastructure and delivery: CI pipelines, GitHub Actions security, container images, Kubernetes workloads and cloud least privilege.

## Scope
Only code, configuration and flows that already exist in the project. Do not add features, screens or dependencies to satisfy a rule.

## Applicability
Load only the topics relevant to the detected project. Each rule has `requires` capabilities and agent conditions; a rule whose capability is absent is NOT_APPLICABLE. Do not treat an installed dependency as proof that a feature is active.

Topics:
- `ci-pipeline-quality` (9 rules): GitLab CI settings and general pipeline hygiene such as required checks, frozen installs and artifact promotion. Rules: `references/rules-ci-pipeline-quality.md`
- `github-actions-security` (9 rules): GitHub Actions workflows for pinned actions, token permissions, untrusted triggers, injection and secret exposure. Rules: `references/rules-github-actions-security.md`
- `container-image-quality` (6 rules): Dockerfiles for non-root users, pinned bases, minimal images, ignore files and secrets in layers. Rules: `references/rules-container-image-quality.md`
- `kubernetes-workload-quality` (11 rules): Kubernetes manifests for resources, probes, security contexts, disruption budgets and secrets. Rules: `references/rules-kubernetes-workload-quality.md`
- `cloud-iac-least-privilege` (6 rules): infrastructure-as-code for remote state, wildcard IAM, public storage and environment separation. Rules: `references/rules-cloud-iac-least-privilege.md`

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
- references/rules-ci-pipeline-quality.md (9 rules): GitLab CI settings and general pipeline hygiene such as required checks, frozen installs and artifact promotion
- references/rules-github-actions-security.md (9 rules): GitHub Actions workflows for pinned actions, token permissions, untrusted triggers, injection and secret exposure
- references/rules-container-image-quality.md (6 rules): Dockerfiles for non-root users, pinned bases, minimal images, ignore files and secrets in layers
- references/rules-kubernetes-workload-quality.md (11 rules): Kubernetes manifests for resources, probes, security contexts, disruption budgets and secrets
- references/rules-cloud-iac-least-privilege.md (6 rules): infrastructure-as-code for remote state, wildcard IAM, public storage and environment separation
<!-- qualityguard:references:end -->
