# Fixture application brief

Create a small but realistic application pair under `fixtures/apps/<name>-flawed/` and `fixtures/apps/<name>-clean/`
(10-25 source files each, same features, buildable-looking but not required to build). The flawed app seeds 12-20 realistic,
objectively demonstrable defects that map to EXISTING rules (find them with `grep -il "<topic>" rules/**/*.yaml`, read the rule, make
the seeded defect match its failSignals/checks; rule files are being enriched concurrently, so IDs are stable but content may grow).
Also include 5-8 tricky NEAR-MISSES in the flawed app (valid equivalents, shared wrappers, intentional exceptions) that a careful
auditor must NOT report, and the clean app implements every behavior correctly (and includes the same near-miss structures).
Write `expected.json` in each app: `{"app": "...", "seeded": [{"ruleId": "...", "file": "relative/path", "line": N, "quote": "verbatim text on that line", "why": "..."}], "nearMisses": [{"ruleId": "...", "file": "...", "line": N, "why": "valid because ..."}], "notApplicable": ["RULE-ID", ...]}`
where `quote` and `line` must be exactly right (verify with grep -n) and `notApplicable` lists 5+ rules that must not apply (capability absent).
No real secrets: use obviously fake values in the right token format. English only, no ordinary comments in code that explain the seeded bugs
(the defect must not be announced in comments). Do not touch other directories. No git. Report counts of seeded/nearMiss in under 60 words.
