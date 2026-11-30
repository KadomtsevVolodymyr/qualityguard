# Modification policy

QualityGuard runs read-only by default. Every skill, rule, adapter and workflow inherits this policy.

Never change automatically: business logic, pricing or payments, authentication or authorization architecture, public API contracts, database schemas, navigation architecture, design system or branding, production infrastructure or data, store console settings. Never publish or submit builds.

Severity and remediation risk are independent. A critical finding does not authorize a critical change. Any fix that alters product behavior, security boundaries, persisted data, API semantics or commercial behavior needs explicit approval.

Never hide errors, disable tests, suppress lint rules or weaken security controls to make an audit pass. Unverifiable fixes are reported as unverified.
