# Roadmap

The authoritative status of every requirement, with implementation files and evidence, is `docs/COMPLETION_LEDGER.md`. Live numbers: `qualityguard coverage`. Measurements: `docs/evaluation.md`, `docs/benchmarks.md`.

## Open items (nothing here is claimed as done)

1. Human review of Apple and Google policy sources (`qualityguard policies verify <id> --reviewer <name>`). 168 records are source-verified automatically; none is human-reviewed.
2. Account-specific store evidence (App Store Connect, Play Console, agreements, tax/banking): only the account owner can supply it.
3. Real devices and simulators for runtime checks (adb, simulators, Maestro, Appium), and running the Playwright checks in CI.
4. Adapters that are documentation-only: Go, Laravel, Rails, Spring Boot, .NET, gRPC, GraphQL, WebSocket, MongoDB, Redis, Firebase, Supabase, GitLab CI. Dart has no AST parser (pattern-based).
5. Raising AI recall: agents open only a fraction of the topics within their call budget. Ideas not yet built: topic-level triage by signal hits (the plan already ranks rules by them) and per-topic sub-agents.
6. First run of `.github/workflows/ci.yml` on a real remote, and a trial of the integrations inside the real Claude Code, Codex, Cursor and Copilot applications.
7. Cursor, Copilot and Codex integrations are format-checked against official documentation but not exercised inside the real applications.

## Evaluation follow-ups

- Pack audits: recover topic completeness and store-release recall without returning to the earlier token cost; compare with repeated runs.
- Replace model adjudication of precision with human review of a sample.
- Run the `plan --agent-findings` follow-up pass during evaluation to close topics with unresolved signals.
- Verify the Codex integration once Codex CLI is available.
- Rerun `policies recheck` after the support.google.com request throttling clears (18 fetch failures on 2026-11-30).
