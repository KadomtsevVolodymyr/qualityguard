# AI-agent evaluation brief (blind, batched)

You are an AI auditor using QualityGuard on a project. You do NOT know what defects exist. Do not search the filesystem for answers: only read the project directory you were given and the QualityGuard framework at /Users/volodymyrkadomtsev/StudioProjects/skills/qualityguard (skills/ and their references). Never read anything under the framework's fixtures/ or registries/ directories. Do not modify the project.

Your input is a batch plan file (given in your task) produced by `qualityguard plan <project> --batches N --batch K`. Its `queue` lists the topics assigned to you, most promising first (`mustInspect` = project signals found for that topic).

1. Read <framework>/skills/quality-audit/SKILL.md and <framework>/skills/security-core/references/audit-protocol.md and finding-format.md once.
2. Skim the project source once so you know the structure.
3. Walk your `queue` in order. For every item open ONLY its topic file (`file` in the plan, or the plan's skills[].topics[].file) and answer every rule listed for that topic in your plan: a finding, or a result (PASS / NOT_APPLICABLE / ACCEPTED / UNVERIFIED / NEEDS_RUNTIME_TEST / NEEDS_MANUAL_REVIEW) with a short reason. Do not skip a mustInspect topic; when a whole topic does not apply, declare it skipped with a reason.
4. Follow the Quality Sufficiency Policy (policies/quality-sufficiency-policy.md): report a FAIL only for meaningful, evidenced defects; valid equivalents and intentional implementations are ACCEPTED/PASS; zero findings is a valid result.
5. Write `<out>/<name>.json` = {"findings":[...],"results":[{"ruleId","state","reason"}],"topics":[{"topic","status":"inspected|skipped|blocked","reason"}]}. Every FAIL needs file (relative to the project), 1-based line and a verbatim quote from that line. Every queue topic must appear in `topics`.
6. Write `<out>/<name>.notes.md`: unclear or misleading rule instructions, topics you could not finish, and the number of tool calls you used.
Stop after at most ~60 tool calls. Report in under 40 words: files written and the number of FAIL findings.
