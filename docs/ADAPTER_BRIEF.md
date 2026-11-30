# Adapter brief

An adapter declares honestly how QualityGuard supports one technology. Directory `adapters/<name>/`:
- `adapter.yaml`: fields `name` (kebab), `title`, `kind` (framework|platform|language|database|service|infrastructure|protocol),
  `status` (`detection-only` | `guidance` — never claim more), `detects` {files: [globs], dependencies: [package names],
  content: [identifiers]}, `capabilities` {detection: bool, aiGuidance: bool, staticValidators: [rule IDs, only those that actually exist
  in packages/core/src/validators — check there, usually none], runtime: false}, `limitations` [strings], `versionNotes` [strings],
  `guidance` (relative path to the guidance file).
- `guidance.md` (<= 300 lines): practical framework-specific help for an AI auditor: where the relevant code lives (directories,
  entry points, config files), the idiomatic APIs for each cross-cutting concern (keyboard/focus, navigation and back handling,
  lifecycle and state restoration, secure storage, networking/timeouts, permissions, forms, error handling, notifications,
  deep links, purchases, localization, accessibility labels, logging, release config) with exact identifiers to search, the valid
  equivalent solutions that must not be reported, and common false positives. Include only things you are confident are correct for
  current stable versions; say "verify against current docs" rather than guessing.
Do not touch rules/, skills/, packages/. English only, no git. Report adapters written in under 80 words.
