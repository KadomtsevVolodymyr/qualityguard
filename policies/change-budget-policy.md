# Change budget policy

A remediation round has a budget (`changeBudget.maxTasks`, `changeBudget.maxFiles`, defaults 8 tasks and 15 files). Tasks are taken in priority order; critical, release-blocking and mandatory tasks always fit. The rest are deferred to the next round. Rewriting working code, broad refactors and unrelated cleanup never consume budget because they are never proposed.
