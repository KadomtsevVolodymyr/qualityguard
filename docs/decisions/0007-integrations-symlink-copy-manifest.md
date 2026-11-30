# ADR 0007: Integrations install by symlink or copy, with a manifest and markers

- Agents look for skills in different directories and instruction files (`.claude/skills` and `CLAUDE.md`, `.agents/skills` and `AGENTS.md`, Cursor rules, Copilot instructions, or a generic `.qualityguard/skills`).
- `integrate <agent> --target <repo>` installs all skills as symlinks into the agent's skills directory, or as copies with `--copy` (copies carry a `.qualityguard-owned` marker file). It writes an instruction snippet: a marked block `<!-- qualityguard:begin version=... -->` inside an existing `CLAUDE.md` or `AGENTS.md`, or an owned file for Cursor and Copilot.
- A manifest `.qualityguard/integrations/<agent>.json` records version, mode, skills and the instruction file. `update` refreshes every recorded integration, `integrate status` compares versions, `--uninstall` removes only what the manifest and markers prove is owned, and restores the project to its previous state (a created file is deleted when it becomes empty).
- QualityGuard never overwrites or removes a skills directory, symlink target or instruction file it does not own; it reports `skipped ... not managed by QualityGuard` instead.
- `--dry-run` computes the actions without writing.
- The clean-install script verifies that audit leaves the project untouched and that install followed by uninstall restores it byte for byte.
