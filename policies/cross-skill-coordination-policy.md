# Cross-skill coordination policy

Findings from different skills are merged before the remediation plan is built. Findings with the same root cause become one task. When recommendations conflict (rules marked `conflictsWith`, or opposite changes at the same location), resolve by precedence: mandatory store/legal and security > data integrity > accessibility > reliability > UX > UI > performance > style. The losing recommendation is dropped from the plan and listed under coordination notes with the reason. A fix must not undo another skill's accepted result.
