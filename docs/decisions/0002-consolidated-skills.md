# ADR 0002: Twenty-three consolidated global skills with topics

- The catalog first had about 91 fine-grained skills. Agents had to choose among too many descriptions, and each skill carried its own overhead, so fragmentation hurt discovery more than it helped.
- Skills were consolidated (`scripts/consolidate-skills.mjs`) into 23 global skills (for example `security-core`, `ux-forms-input`, `store-apple`, `test-quality-audit`) plus one coordinator, `quality-audit`. The old names are kept as aliases to `<skill>#<topic>` in `registries/skill-aliases.yaml`; the CLI does not read that file.
- Rules stay the single source of truth. Each skill declares its rules in `metadata.rules` and groups them in `topics.yaml`; `skills validate` requires every rule to be in exactly the declared set and in some topic.
- `skills build` generates `references/rules-<topic>.md` from the rules, so a skill never duplicates rule text and the agent loads only the topics that `plan` names.
- Skill directory names equal skill names (ADR 0001).
- Consequence: adding a rule means editing a topic and rebuilding references; CI fails if generated files are stale.
