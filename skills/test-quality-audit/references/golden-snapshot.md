# Golden and snapshot tests

Golden tests compare rendered images against stored baselines. Snapshot tests compare serialized output. Both are useful only when the baseline is reproducible and the diff is reviewed. Use this reference for `matchesGoldenFile`, Playwright `toHaveScreenshot`, Jest and Vitest snapshots, syrupy, Go golden files, swift-snapshot-testing, and Compose screenshot tests.

## Detect
- Flutter: `matchesGoldenFile`, `goldenFileComparator`, `test/**/goldens/*.png`, `golden_toolkit`, `alchemist`.
- Web: `toHaveScreenshot`, `toMatchSnapshot`, `toMatchInlineSnapshot`, `jest-image-snapshot`, `__snapshots__/*.snap`, Storybook screenshot runners.
- Python: `syrupy`, `pytest-mpl`. Go: `testdata/*.golden`, `-update` flags. Swift: `SnapshotTesting`, `assertSnapshot`. Kotlin: Paparazzi, Roborazzi, Compose screenshot tests.

## Check
- Fonts are the app's real fonts, not placeholder glyphs (TQA-GLD-001).
- Viewport and pixel ratio are explicit (TQA-GLD-002).
- Locale and text direction are set, and right-to-left is covered when shipped (TQA-GLD-003).
- Snapshots contain no timestamps, random ids or absolute paths (TQA-GLD-004).
- Animations, spinners and carets are settled or disabled (TQA-GLD-005).
- Loading, empty, error and disabled states have goldens where they change layout (TQA-GLD-006).
- Tolerance is small enough to catch a visible color change (TQA-GLD-007).
- Recording and comparison use one pinned environment, or baselines are keyed per platform (TQA-GLD-008).
- Baselines change only through a reviewed command (TQA-INT-003).

## Valid equivalents
- Playwright: `animations: 'disabled'`, `caret: 'hide'`, `maxDiffPixelRatio` set from a measured noise floor, and `snapshotPathTemplate` with `{platform}`.
- Flutter: a shared `loadAppFonts()` helper in the golden setup, and `pumpAndSettle` with a timeout.
- Jest: a serializer that replaces dates and ids with placeholders, and property matchers for dynamic fields.
- Native: a fixed locale and device configuration in the test host.

## Typical findings
- Flutter golden baseline with Ahem-style boxes instead of text.
- Snapshot containing `createdAt` timestamps that change every run.
- Playwright screenshot with a blinking caret in a text field.
- `maxDiffPixelRatio: 0.2` on a full-page screenshot.
- CI step `flutter test --update-goldens` that always passes.
- Single success-state golden for a screen with an error branch.

## Mutation hints
- Change a color token or padding in the theme and confirm at least one golden fails. If none fails, the suite does not protect visual output (measured only if run).

## False positives
- Snapshots of serialized wire formats, where the snapshot is the contract (TQA-ASR-006 exception).
- Intentional design changes with baselines updated in the same reviewed change.
- Components that are deliberately not pixel-compared and have structural tests instead.
- Environment differences that are documented and handled by per-platform baseline keys.

## Runner notes
- Flutter: golden tests on Linux CI and macOS developer machines can differ; check the platform used to record.
- Jest: `-u` and `--updateSnapshot` are integrity-relevant; never accept in CI.
- Playwright: `--update-snapshots` must be run in the pinned Docker image, not on a laptop.
- syrupy: `--snapshot-update` is integrity-relevant.

## Evidence to cite
- The golden or snapshot file path, the test name and line, and the specific visual or serialized problem. For tolerance findings, cite the configured value and state whether a measured noise value exists.
