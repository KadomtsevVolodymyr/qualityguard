# a11y-focus-input: rule instructions

Generated from the rule registry. Do not edit by hand.

## ACC-FOC-001 All functionality is keyboard operable
high | conditional | fix risk moderate | autofix none | requires: webUi
Intent: Allow keyboard-only use.
Checks:
  - Tab through the page
  - Find mouse-only handlers
Mode: ai-assisted. Look in: Mouse-only handlers: onClick on div, span or li without role, tabIndex or key handler in **/*.tsx, **/*.jsx, **/*.vue, **/*.svelte | Custom widgets: onmousedown, onpointerdown, onmouseover without a keyboard equivalent in **/*.ts, **/*.tsx | Native elements: button, a, input, select used as expected
FAIL when:
  - A clickable element has no keyboard focus and no Enter or Space handler
  - An action is available only by drag or hover with no keyboard path
PASS/ACCEPT when:
  - Every interactive control can be reached and operated with the keyboard alone
  - Native button, a, input or select elements
  - Library primitives that implement keyboard handling and roles
  - Free-form drawing controls listed as an exception, where a keyboard alternative is documented
Exceptions:
  - Free-form drawing
Full procedure and acceptance criteria: `qualityguard rules explain ACC-FOC-001`

## ACC-FOC-002 Visible focus indicator
medium | conditional | fix risk low | autofix none | requires: webUi
Intent: Show where focus is.
Checks:
  - Check outline styles
  - Tab through
Mode: ai-assisted. Look in: Focus styles: outline: none, outline: 0, outline-width: 0, :focus { outline } rules in **/*.css, **/*.scss, styled-components and CSS-in-JS in **/*.tsx | Replacement focus styles: :focus-visible, box-shadow or border on :focus in the same files | Global resets: *, button, input rules with outline removal
FAIL when:
  - Focusable controls have outline removed and no replacement focus style
  - A global reset removes focus outlines from links, buttons and inputs
PASS/ACCEPT when:
  - Every focusable control shows a visible focus indicator when focused
  - Outline removed and replaced by a visible focus style of adequate contrast
  - Browser default focus ring left in place
  - Native styles listed as an exception
Exceptions:
  - Native styles
Full procedure and acceptance criteria: `qualityguard rules explain ACC-FOC-002`

## ACC-FOC-003 Focus moves into dialogs and returns
medium | conditional | fix risk moderate | autofix none | requires: none
Intent: Manage focus at open and close of overlays.
Checks:
  - Open dialog with assistive tech
  - Close
Mode: ai-assisted. Look in: Flutter: showDialog, showModalBottomSheet, FocusScope, autofocus:, FocusNode.requestFocus in lib/**/*.dart | SwiftUI: .sheet, .alert, @FocusState, accessibility focus in **/*.swift | Compose: Dialog, ModalBottomSheet, LaunchedEffect with requestFocus in **/*.kt | Web: role="dialog", aria-modal, focus trap libraries, showModal() in **/*.tsx, **/*.html
FAIL when:
  - Focus stays on the screen behind an open modal, so keyboard or assistive focus lands outside the dialog
  - Closing a dialog drops focus to the top of the page or to nothing
PASS/ACCEPT when:
  - Focus moves into the overlay on open, stays inside while open, and returns to the trigger on close
  - Framework dialog or sheet that manages focus by default, verified in the library version used
  - Non-modal popovers listed as an exception
Exceptions:
  - Non-modal popovers
Full procedure and acceptance criteria: `qualityguard rules explain ACC-FOC-003`

## ACC-FOC-004 No keyboard traps
high | conditional | fix risk moderate | autofix none | requires: none
Intent: Make sure users can always move away.
Checks:
  - Navigate
  - Find traps
Mode: ai-assisted. Look in: Web: keydown handlers that call preventDefault on Tab, focus loops, custom focus trapping in **/*.tsx, **/*.ts | Flutter: FocusScope with trapping, Focus widgets with onKeyEvent returning handled for Tab in lib/**/*.dart | Embedded content: iframe, embedded editors, custom input components that capture Tab in **/*.tsx, **/*.kt
FAIL when:
  - Keyboard focus cannot leave a component by Tab, Shift+Tab, or Escape
  - An embedded editor captures Tab with no documented way out
PASS/ACCEPT when:
  - Focus can move into and out of every component using the keyboard
  - Modal focus trap that releases on Escape or close and returns focus
  - Text editor that uses Tab for indentation and documents a keyboard exit (Escape)
  - Framework focus management with a standard escape path
Runtime check: On web, use only the keyboard to move through every page and component, including modals, embedded editors and custom widgets. Confirm focus can always leave with Tab, Shift+Tab or Escape. Record any component where it cannot.
Exceptions:
  - No documented exceptions beyond platform-standard behavior
Full procedure and acceptance criteria: `qualityguard rules explain ACC-FOC-004`

## ACC-FOC-005 Focus after route change
medium | conditional | fix risk moderate | autofix none | requires: none
Intent: Move focus to new content.
Checks:
  - Navigate with screen reader
Mode: ai-assisted. Look in: Web routers: next/navigation, react-router navigate, vue-router afterEach, document.title updates, focus() after navigation in **/*.tsx, **/*.ts | Flutter: Navigator push, GoRouter, route observers, Semantics with header or focus request in lib/**/*.dart | SwiftUI: NavigationStack, navigationTitle, accessibility focus or announcement after push in **/*.swift | Compose: NavHost, LaunchedEffect with focus on destination in **/*.kt
FAIL when:
  - After an in-app route change, focus stays on the element that was activated on the previous screen
  - The page title does not change and no announcement is made on route change
PASS/ACCEPT when:
  - After route change, focus or an announcement lands on the new screen title or main content
  - Native platform navigation that moves focus to the new screen title by default
  - Router that announces the route change (route announcer) and updates the title
  - Native navigation listed as an exception
Exceptions:
  - Native navigation
Full procedure and acceptance criteria: `qualityguard rules explain ACC-FOC-005`

## ACC-FOC-006 Focus order is logical
medium | conditional | fix risk moderate | autofix none | requires: none
Intent: Order matches meaning.
Checks:
  - Tab order test
Mode: runtime. Look in: Web: tabIndex values greater than 0, CSS order, flex-direction: row-reverse, absolute positioning that changes visual order in **/*.tsx, **/*.css | Flutter: FocusTraversalGroup, FocusTraversalOrder, Stack child order in lib/**/*.dart | Native: accessibilityElements, ordering of subviews, Compose focusOrder in **/*.swift, **/*.kt
FAIL when:
  - Keyboard focus jumps between distant parts of the screen against the visual order
  - Positive tabIndex or CSS order makes focus skip or reverse visible sections
PASS/ACCEPT when:
  - Keyboard and assistive focus follow the visual and logical reading order
  - DOM or widget order that matches the visual order, with no overrides
  - Single-column screens listed as an exception
  - Explicit traversal groups that match the visual reading order
Runtime check: Tab (or swipe with a screen reader) through each screen with multiple columns, cards or floating controls. Confirm focus follows the visual order from top to bottom and left to right, and record any jump.
Exceptions:
  - No documented exceptions beyond platform-standard behavior
Full procedure and acceptance criteria: `qualityguard rules explain ACC-FOC-006`

## ACC-FOC-007 Error focus after validation
medium | conditional | fix risk moderate | autofix none | requires: validatedForm
Intent: Move focus to the first error or summary.
Checks:
  - Submit invalid form
Mode: ai-assisted. Look in: Flutter: Form, validator:, FormState.validate, TextFormField errorText, requestFocus in lib/**/*.dart | SwiftUI: validation state, @FocusState, error text in **/*.swift | Compose: isError, supportingText, focusRequester in **/*.kt | Web: react-hook-form setFocus, formik errors, aria-invalid, aria-describedby error ids, role=alert in **/*.tsx
FAIL when:
  - After a failed submit, focus stays on the submit button and the error is not announced
  - Error text is shown visually but no focus change or announcement reaches assistive technology
PASS/ACCEPT when:
  - After a failed submit, focus or an announcement targets the first error or summary
  - Focus moved to the first invalid field or to an error summary that receives focus
  - Inline errors announced with a live region when they appear
  - Framework validation that focuses the first invalid field by default
Exceptions:
  - Inline live errors
Full procedure and acceptance criteria: `qualityguard rules explain ACC-FOC-007`

## ACC-FOC-008 Switch Control and external keyboard support
low | optional | fix risk moderate | autofix none | requires: none
Intent: Controls reachable by switch and hardware keyboard.
Checks:
  - Test with switch access
Mode: runtime. Look in: iOS: accessibility traits, accessibilityElements, custom actions for Switch Control in **/*.swift | Android: focusable, importantForAccessibility, focus order and Switch Access compatibility in **/*.kt, **/*.xml | Hardware keyboard: onKeyEvent, keyboard shortcuts, focus ring on Android and iPad in **/*.kt, **/*.swift, **/*.dart
FAIL when:
  - A custom control cannot be focused by switch or external keyboard and has no accessible action
  - A keyboard-only shortcut is the only way to perform an action
PASS/ACCEPT when:
  - Every control can be focused and activated with switch access or an external keyboard
  - Native controls that Switch Control and Switch Access already reach
  - Custom controls that expose focusable elements and accessibility actions
  - Games listed as an exception
Runtime check: Enable Switch Control (iOS) or Switch Access (Android), or connect an external keyboard, and step through each main screen. Confirm each control can be focused and activated, and note any that cannot.
Exceptions:
  - Games
Full procedure and acceptance criteria: `qualityguard rules explain ACC-FOC-008`

## ACC-FOC-009 Skip repetitive content
low | conditional | fix risk low | autofix conditional | requires: webUi
Intent: Offer skip link on repeated blocks.
Checks:
  - Check skip link
Mode: ai-assisted. Look in: Skip links: a href="#main" or href="#content", skip-to-content components in **/*.tsx, **/*.html, layout files | Landmarks: main, nav, header and role attributes in layout components | Repeated navigation: header or sidebar components rendered on every page
FAIL when:
  - Pages have repeated navigation before the main content and no skip link or landmark to bypass it
  - The skip link target id does not exist
PASS/ACCEPT when:
  - A working skip link or landmark structure lets keyboard users reach main content directly
  - Skip link as the first focusable element targeting the main content
  - Landmark regions (main, nav) used to bypass repeated blocks
  - Simple pages with no repeated navigation, listed as an exception
Exceptions:
  - Simple pages
Full procedure and acceptance criteria: `qualityguard rules explain ACC-FOC-009`

## UX-INT-003 Focus and keyboard survive list rebuilds
medium | conditional | fix risk moderate | autofix none | requires: none | confirm: The app shows lists with editable fields that change
Intent: Keep focus and the on-screen keyboard where the user left them when a list rebuilds.
Checks:
  - Find lists that contain text fields and that add, remove or reorder items
  - Check whether item widgets have stable identity (keys, ids)
  - Check whether a rebuild recreates the focused field
Mode: ai-assisted. Look in: Flutter: ListView.builder with TextField children and no key, or key: UniqueKey(), or keys built from index in lib/**/*.dart | SwiftUI: ForEach with id: \.self on changing data holding TextField in **/*.swift | Compose: LazyColumn items without key holding BasicTextField in **/*.kt | React: key={index} or key from Math.random() on input rows in **/*.tsx
FAIL when:
  - After an item is removed or added, the focused text field loses focus and the keyboard closes while the user is typing
  - After an action refreshes a list, focus jumps to the top of the screen with no announcement
PASS/ACCEPT when:
  - Focus stays on the same field across list updates unless the user's action moved it
  - Stable keys tied to item ids so focus survives inserts and removes
  - Focus moved on purpose to a newly added item
Runtime check: Open a screen with a text field inside a list. Type, then add or remove another row elsewhere in the list. Confirm the field keeps focus and the keyboard stays open.
Exceptions:
  - Focus moved on purpose to a newly created item
Full procedure and acceptance criteria: `qualityguard rules explain UX-INT-003`
