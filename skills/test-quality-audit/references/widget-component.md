# Widget and component tests

Widget and component tests render one UI unit and interact with it. They sit between unit tests and end-to-end tests. Use this reference for Flutter `testWidgets`, React Testing Library, Vue Test Utils, Svelte Testing Library, SwiftUI or UIKit view tests, and Compose UI tests.

## Detect
- Flutter: `testWidgets(`, `pumpWidget`, `find.byKey`, `find.text`, `tester.tap`, `flutter_test` imports.
- React and Preact: `@testing-library/react`, `render(`, `screen.getBy...`, `userEvent`, `fireEvent`, Enzyme `shallow` or `mount`.
- Vue: `@vue/test-utils` `mount`, `wrapper.find`, `wrapper.vm`.
- Svelte: `@testing-library/svelte`, `render(`.
- Native: XCTest UI tests with `XCUIApplication` (E2E-like), SwiftUI `ViewInspector`, Espresso `onView`, Compose `createComposeRule`, `onNodeWithText`.

## Check
- Interactions assert an outcome: a callback argument, navigation, a visible state change or a request (TQA-MUT-009).
- Queries use roles, labels, keys or test ids, not positions or generated classes (TQA-MNT-002, TQA-MNT-005).
- Async UI is awaited or pumped before assertions (TQA-ASR-005). Flutter: `pumpAndSettle` with a bounded duration, or `pump(duration)` for a known delay.
- Loading, empty and error states are asserted, not only the success state (TQA-COV-005, TQA-GLD-006).
- Enzyme `wrapper.state()` and `instance()` reads are private-detail coupling (TQA-MNT-001).

## Valid equivalents
- Role queries with accessible names (`getByRole('button', { name: ... })`) and Flutter `find.bySemanticsLabel`.
- Keys on list items and `find.byKey(ValueKey(...))`.
- A widget test that asserts a callback was invoked with the right arguments when navigation is delegated to a parent.
- Platform-channel mocks in Flutter tests when the channel is external.

## Typical findings
- `find.byType(Column).at(2)` or `nth-child` chains that break on a layout change.
- Tap test that asserts `findsOneWidget` for the button only.
- `pumpAndSettle` missing after a tap, so the test reads the state before the async work completes.
- Provider or bloc replaced by a mock that returns the final state, so the screen's loading logic never runs.
- `waitFor` with a timeout of many seconds used to paper over a slow render (TQA-INT-004).

## Mutation hints
- Remove the `onPressed` or `onClick` callback and the `setState` or dispatch call. Each surviving mutant is a finding (TQA-MUT-009).
- Swap a conditional that chooses between loading, error and content branches.

## False positives
- A widget test that asserts structure intentionally, for a design-system contract, with the golden in another suite.
- Platform-specific widgets that cannot render in the test host (native views) when a device test covers them.
- Enzyme shallow tests kept for a legacy component, marked as such.

## Runner notes
- Flutter: `flutter test` with `--plain-name` filters; `testWidgets` without `pumpAndSettle` in animated screens is a common flake source.
- React Testing Library: prefer `findBy` for async results, and do not wrap every query in `act` by hand.
- Compose: `waitForIdle()` before assertions on animated content.
- XCUITest: `waitForExistence(timeout:)` with a sensible timeout, not `sleep`.

## Evidence to cite
- The test name, file and line, the widget or component file and line, and the interaction or state left untested.
