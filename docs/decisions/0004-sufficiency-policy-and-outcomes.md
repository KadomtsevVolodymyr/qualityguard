# ADR 0004: Sufficiency policy and the ACCEPTED and OPTIONAL states

- Audits that report every deviation from a generic best practice never converge: each fix invites new findings. The target is sufficient production quality, not theoretical perfection (`policies/quality-sufficiency-policy.md`).
- A finding is reported only when the rule applies, evidence exists, the impact is meaningful and the fix is proportionate. Different is not incorrect; style, length and test-count preferences are not findings. Zero findings is a valid result.
- Two extra outcomes carry judgment without hurting the score: ACCEPTED (a valid alternative or an intentional implementation) and OPTIONAL (useful but non-essential, hidden unless `--show-optional`). Neither affects the score.
- UNVERIFIED, NEEDS_AI_REVIEW, NEEDS_RUNTIME_TEST and NEEDS_MANUAL_REVIEW are never success. With no open findings but pending rules the overall status is "Insufficient verification", not a pass.
- Rules express this through `validEquivalents`, `falsePositiveIndicators` and `classification: optional`.
- Mandatory rules (backed by Apple or Google policy) cannot be accepted or excepted without approval evidence.
