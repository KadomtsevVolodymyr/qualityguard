# ADR 0008: Runtime checks are opt-in and localhost-only by default

- Some rules cannot be settled by reading code. Running a project, its tests or a browser against it executes code and can have side effects.
- Every runtime runner (`runtime api|web|flutter`, `tests mutate`) refuses to execute without `--allow-execute`; without it each check is BLOCKED with an explanation.
- API and web checks accept only `localhost`, `127.0.0.1` and `::1`. Another host needs `--allow-host`, which replaces the default list. Redirects are not followed and paths cannot leave the base origin. API checks use only GET, HEAD and OPTIONS unless mutating checks are explicitly allowed.
- QualityGuard never installs tools. A missing Playwright, Flutter or adb yields BLOCKED with an install instruction.
- A BLOCKED, partial or failed runtime result maps to NEEDS_RUNTIME_TEST on the rule; only a complete PASS maps to PASS. Output is truncated and redacted.
- Mutation testing runs in a temporary copy of the project and requires the same flag.
- Consequence: an audit without runtime results reports runtime-mode rules as NEEDS_RUNTIME_TEST, which keeps the overall status at "Insufficient verification" rather than claiming a pass.
