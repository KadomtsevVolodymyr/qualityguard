# Quick start

```bash
npm install
npm test
node apps/cli/dist/src/main.js audit fixtures/flutter-flawed --format markdown
node apps/cli/dist/src/main.js audit <path> --format sarif --out .qualityguard/reports
node apps/cli/dist/src/main.js coverage
```

`audit` is read-only for the audited project. Reports, history and caches go to a QualityGuard workspace under `~/.qualityguard/workspaces/<hash>/` (or `--reports-dir`); the CLI refuses a reports directory inside the project unless `--allow-reports-in-project` is given.

Result states: a rule is PASS or FAIL only when an executable validator ran. Everything else is NOT_APPLICABLE, NOT_CHECKED, or NEEDS_MANUAL_REVIEW. Currently only 2 rules (UX-INP-001, UX-INP-003) have a validator, for Flutter, using pattern-based static analysis (medium confidence, no Dart AST).

## Install skills into an agent
```bash
node apps/cli/dist/src/main.js skills install --target ~/.claude/skills
node apps/cli/dist/src/main.js skills uninstall --target ~/.claude/skills
```
Skills are symlinked (or copied with `--copy`). Existing entries that are not QualityGuard links are never overwritten or removed. Any Agent Skills compatible tool can use another `--target`.
