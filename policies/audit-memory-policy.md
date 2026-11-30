# Audit memory policy

Finding fingerprints (rule, file, normalized observation; line-independent), decisions (accepted, optional) and per-audit snapshots persist in the reports directory outside the audited project. Later audits classify each finding as new, resolved, unchanged, accepted, reopened or regression, with the reason for any reopening. Accepted decisions hold while the cited file content is unchanged. Rule-count or scope changes are never treated as improvement or regression by themselves.
