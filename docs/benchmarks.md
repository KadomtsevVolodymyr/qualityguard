# Benchmarks

Measured on 2026-11-30, node v25.2.1, darwin. Fixture projects are small (19-25 source files), so absolute times are tiny; the useful signals are file reads, cache hits and finding consistency. No token or cost data is available in this environment and none is reported.

| Project | Scenario | Wall ms | Registry load ms | Static ms | Unique files read | Read calls | Validators cached | Hit rate | Findings | Same findings as cold full |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| flutter-notes-flawed | cold full | 840 | 800 | 23 | 23 | 179 | 0 | 0 | 9 | n/a |
| flutter-notes-flawed | warm full | 847 | 820 | 12 | 0 | 0 | 20 | 1 | 9 | n/a |
| flutter-notes-flawed | incremental (1 changed file) | 71 | 50 | 2 | 1 | 9 | 0 | 0 | 0 | n/a |
| flutter-notes-flawed | repeated, unchanged | 62 | 37 | 13 | 0 | 0 | 20 | 1 | 9 | yes |
| flutter-notes-flawed | after small local modification | 77 | 49 | 14 | 20 | 172 | 12 | 0.6 | 9 | yes |
| flutter-notes-flawed | after shared dependency modification | 52 | 28 | 7 | 1 | 1 | 19 | 0.95 | 9 | yes |
| react-shop-flawed | cold full | 926 | 904 | 14 | 18 | 68 | 0 | 0 | 4 | n/a |
| react-shop-flawed | warm full | 78 | 58 | 6 | 0 | 0 | 8 | 1 | 4 | n/a |
| react-shop-flawed | incremental (1 changed file) | 75 | 62 | 1 | 1 | 4 | 0 | 0 | 0 | n/a |
| react-shop-flawed | repeated, unchanged | 78 | 61 | 5 | 0 | 0 | 8 | 1 | 4 | yes |
| react-shop-flawed | after small local modification | 82 | 52 | 18 | 17 | 67 | 4 | 0.5 | 4 | yes |
| react-shop-flawed | after shared dependency modification | 72 | 58 | 5 | 0 | 0 | 8 | 1 | 4 | yes |
| express-orders-flawed | cold full | 1000 | 976 | 13 | 15 | 57 | 0 | 0 | 8 | n/a |
| express-orders-flawed | warm full | 67 | 51 | 5 | 0 | 0 | 15 | 1 | 8 | n/a |
| express-orders-flawed | incremental (1 changed file) | 62 | 54 | 1 | 1 | 4 | 0 | 0 | 2 | n/a |
| express-orders-flawed | repeated, unchanged | 79 | 57 | 5 | 0 | 0 | 15 | 1 | 8 | yes |
| express-orders-flawed | after small local modification | 82 | 61 | 10 | 13 | 49 | 11 | 0.73 | 8 | yes |
| express-orders-flawed | after shared dependency modification | 93 | 67 | 14 | 13 | 13 | 14 | 0.93 | 8 | yes |

Notes: incremental audits inspect only the changed file, so their findings legitimately cover that file only. The registry load (rules, sources, skills) is cached by file signature; a full audit (`fullAudit`) bypasses both the registry cache and the validator result cache, so the cold row includes a fresh registry load. A modification invalidates only validators that read the modified file (cache entries record the files each validator read) or that depend on the file list; AI-assisted rules are never cached.
