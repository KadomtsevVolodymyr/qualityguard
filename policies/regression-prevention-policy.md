# Regression prevention policy

Every remediation task lists the other rules and features touching the same files, the behavior that must remain unchanged, and the verification that proves it. A fix is complete only after the original finding re-checks as resolved and no new finding appears in the touched scope. Tests, goldens and snapshots are never edited to make a fix pass (see test-integrity-policy.md).
