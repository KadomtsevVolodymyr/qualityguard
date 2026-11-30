# ADR 0005: Audit memory keyed by fingerprint and bound to file hashes

- Repeated audits must not re-raise settled findings, and must not hide real regressions.
- Findings have line-independent fingerprints (rule, file, normalized observation), so moving code does not create a new finding.
- A per-project history file in the reports directory (outside the audited project) keeps the last 20 audit snapshots and all decisions. Each audit classifies findings as new, unchanged, resolved, accepted, reopened or regression (a resolved fingerprint that returned).
- A decision stores the SHA-256 prefix of the cited file. While the file is unchanged the finding stays ACCEPTED or OPTIONAL; when it changes the finding is reopened with a stated reason. Decisions on mandatory rules need approval evidence.
- `project-context.yaml` can hold intentional decisions inside the repository, optionally bound to an evidence file hash in the same way.
- Limit: a hash is per file, so a decision is invalidated by any change to that file, including unrelated ones. This errs toward re-review. A change in rule count or scope is never reported as improvement or regression by itself (`policies/audit-memory-policy.md`).
