---
name: database-quality
description: "Audits database quality: schema integrity, migration safety, queries and pooling for SQL and NoSQL stores. Use when a project owns a database schema or queries."
compatibility: Read-only audit. Static analysis of source files; optional runtime checks in a local test environment.
metadata:
  version: 0.2.0
  rules: DB-CON-001 DB-CON-002 DB-CON-003 DB-CON-004 DB-IDX-001 DB-IDX-002 DB-IDX-004 DB-IDX-005 DB-SQL-001 DB-SQL-002 DB-MYS-001 DB-MNG-001 DB-MNG-002 DB-MNG-003 DB-BKP-001 DLC-SFT-001 DB-MIG-001 DB-MIG-002 DB-MIG-003 DB-MIG-004 DB-MIG-005 DB-MIG-006 DB-MIG-007 TST-MIG-001 REL-RBK-002 DB-IDX-003 DB-QRY-001 DB-QRY-002 DB-QRY-003 DB-QRY-004 DB-POOL-001 DB-POOL-002 DB-POOL-003 DB-TXN-001 DB-TXN-002 DB-TXN-003 DB-TXN-004 DB-TXN-005 TST-INT-001
---

# database quality

## Purpose
Audits database quality: schema integrity, migration safety, queries and pooling for SQL and NoSQL stores.

## Scope
Only code, configuration and flows that already exist in the project. Do not add features, screens or dependencies to satisfy a rule.

## Applicability
Load only the topics relevant to the detected project. Each rule has `requires` capabilities and agent conditions; a rule whose capability is absent is NOT_APPLICABLE. Do not treat an installed dependency as proof that a feature is active.

Topics:
- `database-schema-integrity` (16 rules): constraints, indexes and data types in relational and document schemas. Rules: `references/rules-database-schema-integrity.md`
- `database-migration-safety` (10 rules): migration files for lock safety, expand-contract compatibility, destructive operations and rollback plans. Rules: `references/rules-database-migration-safety.md`
- `database-query-and-pooling` (13 rules): N+1 queries, unbounded results, injection-safe queries, connection pools and transactions. Rules: `references/rules-database-query-and-pooling.md`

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
- references/rules-database-schema-integrity.md (16 rules): constraints, indexes and data types in relational and document schemas
- references/rules-database-migration-safety.md (10 rules): migration files for lock safety, expand-contract compatibility, destructive operations and rollback plans
- references/rules-database-query-and-pooling.md (13 rules): N+1 queries, unbounded results, injection-safe queries, connection pools and transactions
<!-- qualityguard:references:end -->
