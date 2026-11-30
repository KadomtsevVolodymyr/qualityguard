# ADR 0003: AI findings are machine-verified for evidence

- Most rules are `ai-instructed`: an agent reads code and reports. Agents can invent line numbers and quotes, and an unverifiable FAIL erodes trust in the whole report.
- A FAIL from an agent must carry a file, a 1-based line and a verbatim quote. `ingest.ts` checks that the file exists inside the project root, the line exists, and the quote appears (whitespace-normalized) from three lines before to two lines after the cited line.
- A FAIL that does not verify is not dropped and not trusted: it becomes UNVERIFIED with low confidence and the reason in the observation. Invalid shapes, unknown rules and paths outside the root are rejected and listed.
- AI findings are marked `aiAssisted`, never get confidence `confirmed`, and an agent PASS cannot override a validator PASS or any FAIL.
- A rule an agent did not inspect stays pending; it is never counted as PASS.
- Limit: this proves the evidence exists, not that the agent's reasoning is right. Precision and recall of AI audits are measured only by `eval score` against fixtures and are not yet established.
