# golden-snapshot-quality: rule instructions

Generated from the rule registry. Do not edit by hand.

## TQA-GLD-001 Golden tests load the app's fonts instead of placeholder or system fonts
medium | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: Baselines rendered with placeholder or machine-local fonts drift between developers and CI and hide real typography changes.
Checks:
  - Check that the golden or screenshot setup registers the app's font assets.
  - Check that baselines are not recorded with system fonts.
Mode: ai-assisted. Look in: Flutter: test/**/*golden*_test.dart, FontLoader, loadFont, GoldenToolkit loadAppFonts, pubspec.yaml fonts: section, Ahem font boxes in baseline PNGs | Web: toHaveScreenshot in **/*.spec.ts, jest-image-snapshot, Storybook screenshot tests, @font-face in test setup
FAIL when:
  - Baseline shows placeholder glyph boxes or the test framework default font
  - Baselines recorded on a developer machine with system fonts and compared elsewhere
PASS/ACCEPT when:
  - App fonts registered in the test setup
  - Baselines recorded in the CI image
  - Setup loads app fonts from project assets
  - Golden tests recorded in the same pinned container used by CI
Exceptions:
  - Tests that intentionally use default fonts and say so in their name or comment
Full procedure and acceptance criteria: `qualityguard rules explain TQA-GLD-001`

## TQA-GLD-002 Golden and screenshot tests pin viewport size and pixel ratio
medium | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: Unpinned viewport or device pixel ratio makes layout regressions invisible or makes every run look different.
Checks:
  - Check each golden test sets a surface size and pixel ratio, directly or via shared config.
  - Check that breakpoints the design defines are covered.
Mode: ai-assisted. Look in: Flutter: tester.binding.setSurfaceSize, tester.view.physicalSize, devicePixelRatioTestValue, physicalSizeTestValue, tester.view.devicePixelRatio | Web: viewport and deviceScaleFactor in playwright.config or test.use, Storybook viewport addon, window.innerWidth overrides | Native snapshot: swift-snapshot-testing precision and traits, Compose screenshot DeviceConfig
FAIL when:
  - Golden tests use the framework default surface with no explicit size
  - Same baseline compared across pixel ratios that render differently
PASS/ACCEPT when:
  - Size and ratio explicit per test or in shared config
  - Each layout breakpoint has a golden
  - Shared helper sets viewport for all goldens
  - Component goldens at intrinsic size with a documented reason
Exceptions:
  - Components rendered at intrinsic size on purpose, documented in the test
Full procedure and acceptance criteria: `qualityguard rules explain TQA-GLD-002`

## TQA-GLD-003 Locale and text direction are pinned in golden and snapshot tests
medium | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: Snapshots that depend on the runner's locale fail on other machines, and layouts that break under right-to-left text ship untested.
Checks:
  - Check that snapshot tests set a locale for localized strings, numbers, dates and currency.
  - Check whether right-to-left locales are covered when the app ships them.
Mode: ai-assisted. Look in: Flutter: locale: on MaterialApp in golden helpers, supportedLocales, Intl.defaultLocale, Directionality in tests | Web: toLocaleString( or Intl.DateTimeFormat in snapshotted components, i18next init in test setup, Playwright locale and timezoneId in use options, dir= attributes | Native: -AppleLanguages launch arguments, Locale.setDefault in Android tests, Compose LocalLayoutDirection
FAIL when:
  - Snapshot output changes with the runner's default locale
  - App ships a right-to-left language with no right-to-left golden
PASS/ACCEPT when:
  - Locale set explicitly in test setup
  - Right-to-left layout covered for shipped locales
  - Shared test helper that sets locale for all goldens
  - Snapshot of a component without localized text
Exceptions:
  - Tests of locale formatting code that set the locale in each assertion
Full procedure and acceptance criteria: `qualityguard rules explain TQA-GLD-003`

## TQA-GLD-004 Snapshots do not serialize volatile values
medium | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: Timestamps, random identifiers and machine paths in snapshots change on every run, so developers stop reading snapshot diffs.
Checks:
  - Open snapshot files and search for values that change between runs.
  - Check whether serializers or matchers mask them.
Mode: ai-assisted. Look in: Jest and Vitest: toMatchSnapshot, toMatchInlineSnapshot, expect.any and snapshotSerializers config | pytest: syrupy snapshot assertions, Go testdata/*.golden files, RSpec match_snapshot, Flutter matchesGoldenFile on widgets showing DateTime, Playwright toMatchSnapshot with dates or uuids in fixtures
FAIL when:
  - Snapshot contains timestamps or UUIDs that differ on every run
  - Snapshot contains absolute local paths or user names
PASS/ACCEPT when:
  - Volatile fields masked or fixed
  - Snapshot diff shows only meaningful changes
  - Values replaced by placeholders through a serializer
  - Property matchers used for dynamic fields
Exceptions:
  - Values fixed by an injected clock or seed
Full procedure and acceptance criteria: `qualityguard rules explain TQA-GLD-004`

## TQA-GLD-005 Animations and loaders settle before a visual capture
medium | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: Captures taken mid-animation, with spinners or blinking carets, produce flaky baselines and hide the settled state.
Checks:
  - Find screenshot tests and check how they wait for the UI to settle.
  - Check baselines for spinners, carets and in-progress transitions.
Mode: ai-assisted. Look in: Flutter: pumpAndSettle versus a single pump() in golden tests, CircularProgressIndicator, LinearProgressIndicator, AnimationController in widgets under test | Web: animations: 'disabled' and caret: 'hide' in toHaveScreenshot, Cypress screenshot options, Storybook disableAnimations, CSS transition and @keyframes | Native: Compose waitForIdle, XCUITest waits before snapshot
FAIL when:
  - Baseline captured with a spinner visible in a screen that should be settled
  - Text input baseline includes a blinking caret
PASS/ACCEPT when:
  - Bounded settle wait or disabled animations
  - Captures taken after content loads
  - Global configuration disabling animations
  - Loader state captured on purpose
Exceptions:
  - Golden tests whose purpose is the loading state
Full procedure and acceptance criteria: `qualityguard rules explain TQA-GLD-005`

## TQA-GLD-006 Golden suites cover loading, empty, error and disabled states
medium | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: A visual suite that only captures the success state never shows the layouts users see while loading, empty or failing.
Checks:
  - List the states each screen or component handles in code.
  - Check which states have a golden or screenshot.
Mode: ai-assisted. Look in: Golden and screenshot test files: *golden*_test.dart, *.visual.spec.ts, *.stories.tsx with a storybook test runner, Compose screenshot tests | State branches in code: loading, empty, error, disabled, selected, focused, long localized text, dark theme
FAIL when:
  - Screen with loading and error branches has a golden only for success
  - Empty-list layout has no golden although the code renders a distinct placeholder
PASS/ACCEPT when:
  - Each layout-changing state has a golden
  - Gaps recorded with the reason they are acceptable
  - States covered by a widget or component test that asserts structure
  - Trivial states that do not change layout
Exceptions:
  - States covered by a structural test that asserts content rather than pixels
Full procedure and acceptance criteria: `qualityguard rules explain TQA-GLD-006`

## TQA-GLD-007 Image comparison tolerance is tight enough to catch visible changes
medium | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: A loose threshold lets a visible color or spacing change pass the comparison, which makes the golden suite decorative.
Checks:
  - Read the tolerance or threshold for each comparison.
  - Check it against the rendering noise measured in the same environment.
Mode: ai-assisted. Look in: Flutter: goldenFileComparator subclass with tolerance, LocalFileComparator overrides | Playwright: maxDiffPixels, maxDiffPixelRatio, threshold in toHaveScreenshot | Jest: jest-image-snapshot failureThreshold and failureThresholdType; swift-snapshot-testing precision and perceptualPrecision; pytest-mpl tolerance
FAIL when:
  - Tolerance large enough that a visibly different button color passes
  - Precision set so low that full-screen goldens cannot detect a layout shift
PASS/ACCEPT when:
  - Tolerance documented and tested with a deliberate change
  - Threshold matches measured noise
  - Small tolerance for measured anti-aliasing noise
  - Perceptual comparison with documented precision
Exceptions:
  - Tolerance set for a known anti-aliasing difference measured on the pinned environment
Full procedure and acceptance criteria: `qualityguard rules explain TQA-GLD-007`

## TQA-GLD-008 Baselines are recorded in the same environment that compares them
medium | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: Baselines recorded on one OS or GPU and compared on another fail for reasons unrelated to the code, so teams stop trusting the suite.
Checks:
  - Find where baselines are recorded and where they are compared.
  - Check that the environment matches or that baselines are keyed per platform.
Mode: ai-assisted. Look in: Playwright snapshotPathTemplate with {platform}, golden directories with _macos, _linux or ci suffixes, Dockerfile or CI image used for recording, scripts that run record flows, Xcode and simulator versions pinned in CI
FAIL when:
  - Baselines recorded on a developer laptop and compared in a Linux CI container
  - Same test has mismatched baselines across platforms with no platform key
PASS/ACCEPT when:
  - Recording and comparison in one pinned image
  - Per-platform keys with sync checks
  - Recording done inside the CI container
  - Per-platform baseline directories with clear keys
Exceptions:
  - Single-platform suite recorded and compared on the same CI image
Full procedure and acceptance criteria: `qualityguard rules explain TQA-GLD-008`
