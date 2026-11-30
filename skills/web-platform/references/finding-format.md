# Finding format

Return a JSON array. One object per finding (FAIL) or per notable non-pass result:

```json
{
  "ruleId": "UX-INP-001",
  "state": "FAIL",
  "file": "lib/login.dart",
  "line": 11,
  "quote": "TextField(decoration: InputDecoration(labelText: 'Email'))",
  "observed": "What the code actually does.",
  "evidence": "Why this proves the rule is violated, including what you ruled out.",
  "confidence": "high",
  "recommendation": "Smallest fix."
}
```

state is one of FAIL, UNVERIFIED, NEEDS_RUNTIME_TEST, NEEDS_MANUAL_REVIEW. file is relative to the project root. quote must appear verbatim within 3 lines of line. confidence is high, medium or low.

The full output file is {"findings": [...], "results": [...], "topics": [...]}. results has one entry per rule you examined ({"ruleId","state","reason"}). topics has one entry per plan queue topic you opened or deliberately did not open: {"topic":"ux-keyboard-experience","status":"inspected"} or {"topic":"...","status":"skipped","reason":"no such feature in the project"} or "blocked" with a reason. A topic with matching project signals that is neither inspected nor declared is reported as a silent omission and must be audited in a follow-up pass.
