# Quality sufficiency policy

The goal is sufficient production quality, not theoretical perfection. Accept an implementation that satisfies its intended functionality, is reasonably secure and reliable, gives understandable interactions, preserves data integrity, meets applicable mandatory requirements, adds no meaningful maintenance problem and shows no demonstrable regression risk. Return PASS even if alternatives exist. Different is not incorrect; simpler is not always better; more abstraction, tests or logging are not automatically improvements.

## Minimum finding threshold
Report a finding only if all hold: the rule applies to the real project; evidence of a problem exists; the impact is meaningful; the implementation is genuinely incorrect, unsafe, unreliable, inaccessible or inconvenient; the fix is proportionate and its benefit exceeds its cost and regression risk; no existing mechanism already satisfies the requirement; the recommendation rests on an objective requirement, not preference. Otherwise do not create an actionable finding. Zero findings is a valid result.

## Outcomes
PASS, FAIL (confirmed meaningful defect or violation), ACCEPTED (valid alternative or intentional implementation), OPTIONAL (useful but non-essential; hidden from the plan by default), NOT_APPLICABLE, UNVERIFIED, NEEDS_RUNTIME_TEST, NEEDS_MANUAL_REVIEW. ACCEPTED and OPTIONAL never lower scores. UNVERIFIED is never counted as success.

## Never report solely because
another architecture, pattern, state manager, framework or newer dependency exists; a function could be split or a class renamed; code could be more abstract; more tests, logs or abstractions are possible; a naming convention is preferred; a valid implementation differs from a generic best practice. Do not enforce file, class or function length, test count, coverage percentage or complexity limits without project-specific evidence of a real problem.

## Severity
Critical: confirmed severe security flaw, serious data loss, catastrophic failure. High: significant functional or security failure, broken critical journey, confirmed release blocker. Medium: meaningful usability, reliability, accessibility or regression-protection problem with realistic impact. Low: confirmed minor defect worth fixing. Informational: observation needing no change. Do not inflate severity; theoretical risks are not confirmed defects. Mandatory store and security requirements are never suppressed by remediation cost.

## Convergence
When nothing meaningful remains, the audit says: "No actionable issues detected. The verified implementation satisfies the applicable quality requirements. No further changes are recommended within the audited scope." Resolved and accepted findings stay closed unless the implementation changed, new evidence appears, requirements or compliance rules changed, new vulnerability information exists, or runtime behavior shows a real problem.
