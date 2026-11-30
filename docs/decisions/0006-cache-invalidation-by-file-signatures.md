# ADR 0006: Result cache invalidated by file signatures, with a 24-hour limit for volatile rules

- Validators are deterministic functions of the files they read, so their hits can be reused when those files are unchanged.
- The cache key is `rule ID | validator adapter | rule version`. The entry stores a content-hash signature (`size:sha256-prefix`; `size:mtime` only above 2 MB) of every file the validator actually read (recorded through `context.readFile`), plus a signature of the file list and detected technologies. Any difference, a different framework `VERSION`, or a rule version bump invalidates it.
- Security, privacy, auth, session, payment and store rules (prefixes SEC, SUP, AUT, ATZ, SES, PRV, APL, GPL, PAY, SUB) expire after 24 hours even if the files are unchanged, because their correctness depends on external knowledge that moves; other rules expire after 7 days.
- Incremental depth neither reads nor writes the cache; `--full` ignores it and the registry cache.
- The registry (rules, sources, skills) has its own cache keyed by path, size and mtime.
- Limit: files above 2 MB use size and mtime and can miss an edit that preserves both; the validator code version is covered only by the framework `VERSION`. `--full` is the escape hatch.
