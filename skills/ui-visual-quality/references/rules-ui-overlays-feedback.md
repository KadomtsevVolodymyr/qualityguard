# ui-overlays-feedback: rule instructions

Generated from the rule registry. Do not edit by hand.

## UI-OVL-001 Dialogs are dismissible and concise
low | conditional | fix risk low | autofix conditional | requires: none
Intent: Keep dialogs short with clear dismissal.
Checks:
  - Review dialog content
  - Check dismiss
Mode: ai-assisted. Look in: Flutter: showDialog, AlertDialog, barrierDismissible in lib/**/*.dart | SwiftUI: .alert, .confirmationDialog, .sheet in **/*.swift | Compose: AlertDialog, Dialog onDismissRequest in **/*.kt | Web: <dialog>, role="dialog", modal libraries in **/*.tsx, **/*.vue
FAIL when:
  - A dialog has no exit control and cannot be dismissed
  - A dialog body is long enough to need scrolling while being used for a simple message
PASS/ACCEPT when:
  - Each dialog has a title, a brief body and a visible exit that works
  - Platform alerts whose content and exit are fixed by the system
  - Mandatory legal or consent dialogs listed as an exception, with a clear accept or decline
Exceptions:
  - Mandatory legal dialogs
Full procedure and acceptance criteria: `qualityguard rules explain UI-OVL-001`

## UI-OVL-002 Snackbars are not the only channel for critical errors
medium | conditional | fix risk low | autofix conditional | requires: none
Intent: Persist important errors beyond transient toasts.
Checks:
  - Find snackbar errors
  - Check duration
Mode: ai-assisted. Look in: Flutter: ScaffoldMessenger.showSnackBar, SnackBar in lib/**/*.dart | Android: Snackbar.make, Toast.makeText in **/*.kt, **/*.java | SwiftUI or UIKit: custom toast or banner views in **/*.swift | Web: toast or notification helpers (toast., notify, snackbar) in **/*.tsx, **/*.ts
FAIL when:
  - A critical error (failed save, failed payment, data loss) is shown only in a transient snackbar or toast with no persistent state or retry
  - Transient error messages are not announced to assistive technology
PASS/ACCEPT when:
  - Critical errors remain visible, or the screen offers a retry or recovery, and the message is announced
  - Critical error also shown in an inline banner, field error or error screen with a retry control
  - Non-critical information messages listed as an exception
Exceptions:
  - Non-critical info
Full procedure and acceptance criteria: `qualityguard rules explain UI-OVL-002`

## UI-OVL-003 Snackbar action is tappable long enough
low | conditional | fix risk low | autofix conditional | requires: none
Intent: Allow time for reading and acting.
Checks:
  - Check durations
  - Test with accessibility timeouts
Mode: ai-assisted. Look in: Flutter: SnackBar duration:, SnackBarAction in lib/**/*.dart | Android: Snackbar.LENGTH_SHORT, LENGTH_LONG, setDuration, SnackbarHostState in **/*.kt | Web: toast duration options (autoClose, duration) in **/*.ts, **/*.tsx
FAIL when:
  - An undo or retry action is shown for a very short fixed duration (for example under about 4 seconds) with no way to keep it open
  - The action disappears before a long message can be read
  - An error, warning or payment result is shown in a snackbar that closes before a typical reader can finish it, and the message has no persistent copy such as inline text, a log entry or a detail screen
PASS/ACCEPT when:
  - Action snackbars stay visible long enough to read and act, or persist until dismissed
  - Error snackbars stay visible long enough for the message length or persist, and the message is also available as inline or persistent text
  - Action snackbar with a duration that scales with text length or an accessibility timeout
  - Snackbars without actions listed as an exception (info only)
Exceptions:
  - Info only
Full procedure and acceptance criteria: `qualityguard rules explain UI-OVL-003`

## UI-OVL-004 Bottom sheets are dismissible and accessible
medium | conditional | fix risk low | autofix conditional | requires: none
Intent: Support drag, scrim and button dismissal.
Checks:
  - Test dismiss
  - Check semantics
Mode: ai-assisted. Look in: Flutter: showModalBottomSheet, DraggableScrollableSheet, isDismissible, enableDrag in lib/**/*.dart | SwiftUI: .sheet, presentationDetents, interactiveDismissDisabled in **/*.swift | Compose: ModalBottomSheet, BottomSheetScaffold in **/*.kt | Web: bottom-sheet or drawer components in **/*.tsx, **/*.vue
FAIL when:
  - A sheet has no visible close control and dismissal works only by drag
  - Dismissal is disabled with no explicit completion or cancel control
PASS/ACCEPT when:
  - The sheet can be dismissed by at least one non-gesture control and by scrim or drag, and focus moves into it
  - Framework sheet with default dismissal and focus handling
  - Blocking flows that intentionally disable dismissal and offer an explicit completion button (listed exception)
Exceptions:
  - Modal blocking flows
Full procedure and acceptance criteria: `qualityguard rules explain UI-OVL-004`

## UI-OVL-005 Sheet content scrolls with keyboard
low | conditional | fix risk low | autofix conditional | requires: editableTextInput
Intent: Make inputs inside sheets usable.
Checks:
  - Test input in sheet
  - Check inset handling
Mode: runtime. Look in: Flutter: TextField inside showModalBottomSheet or DraggableScrollableSheet, viewInsets padding, isScrollControlled in lib/**/*.dart | SwiftUI: TextField inside .sheet, keyboard handling in **/*.swift | Compose: TextField inside ModalBottomSheet with imePadding in **/*.kt | Web: input or textarea inside a drawer or modal in **/*.tsx
FAIL when:
  - A field inside the sheet is hidden behind the keyboard and cannot be scrolled into view
  - The submit button in the sheet is unreachable while the keyboard is open
PASS/ACCEPT when:
  - Fields and the submit action stay visible above the keyboard
  - Sheet that is scrollable and resizes with the keyboard
  - Sheets with no editable input, which the rule excludes
Runtime check: Open each sheet that contains a text field on a phone, focus the lowest field, and confirm the field and the sheet's submit action are visible and reachable above the keyboard.
Exceptions:
  - Non-input sheets
Full procedure and acceptance criteria: `qualityguard rules explain UI-OVL-005`

## UI-OVL-006 Overlays do not stack indefinitely
low | conditional | fix risk moderate | autofix none | requires: none
Intent: Avoid overlapping blocking layers.
Checks:
  - Trigger overlays concurrently
  - Check queueing
Mode: ai-assisted. Look in: Calls that show overlays: showDialog, showModalBottomSheet, present(, .sheet, .alert, AlertDialog, OverlayEntry, Snackbar, toast in **/*.dart, **/*.swift, **/*.kt, **/*.tsx | Queueing or manager code: any class or store that holds pending dialogs or messages
FAIL when:
  - Two blocking overlays are presented at once with no queue or guard
  - Overlays triggered in a loop or from repeated events accumulate without limit
PASS/ACCEPT when:
  - Only one blocking overlay is visible at a time and queued overlays appear in order
  - A single overlay manager that queues or replaces pending overlays
  - Platform-defined presentation order that the framework serializes
  - Alert over a sheet where the platform requires it, listed as an exception
Exceptions:
  - Alerts over sheets by platform
Full procedure and acceptance criteria: `qualityguard rules explain UI-OVL-006`

## UI-OVL-007 Loading overlays are cancellable or bounded
medium | conditional | fix risk moderate | autofix none | requires: none
Intent: Do not trap users behind spinners.
Checks:
  - Inspect modal progress
  - Check timeout
Mode: ai-assisted. Look in: Blocking progress: showDialog with CircularProgressIndicator and barrierDismissible:false in lib/**/*.dart | SwiftUI: ProgressView in sheets or full-screen overlays with .interactiveDismissDisabled in **/*.swift | Compose: Dialog with CircularProgressIndicator in **/*.kt | Web: full-page loading overlays with position:fixed and z-index in **/*.tsx, **/*.css | Timeouts: Future.timeout, withTimeout, URLSession timeoutInterval, AbortController, setTimeout near overlay code
FAIL when:
  - A full-screen loading overlay has no cancel and no timeout, so a stalled request traps the user
  - A timeout dismisses the overlay with no error message or recovery
PASS/ACCEPT when:
  - Overlay can be cancelled or ends by timeout, and the timeout result is shown as an error with a recovery action
  - Blocking progress with a cancel button and a timeout that ends in an error state
  - Very brief operations (listed exception) with a bounded timeout from the network layer
Exceptions:
  - Brief operations
Full procedure and acceptance criteria: `qualityguard rules explain UI-OVL-007`

## UI-OVL-008 Tooltips and hints are not the sole information
low | conditional | fix risk low | autofix conditional | requires: webUi
Intent: Make hover-only information available otherwise.
Checks:
  - Find hover tooltips
  - Check touch and keyboard
Mode: ai-assisted. Look in: Hover-only content: title attributes, onMouseEnter, onMouseOver, :hover CSS rules that reveal text in **/*.tsx, **/*.jsx, **/*.vue, **/*.css | Tooltip components: Tooltip, tooltip, data-tooltip, aria-describedby tooltip roles | Keyboard and touch: onFocus, onTouchStart, onClick handlers on the same trigger
FAIL when:
  - Information needed to use a control appears only on hover, with no focus or touch path
  - A tooltip cannot be dismissed without moving the pointer, or it covers the control it describes
PASS/ACCEPT when:
  - Hover content is also available on focus and tap, and it can be dismissed
  - Tooltip that opens on focus and tap as well as hover and dismisses with Escape
  - Redundant hint whose information is shown in visible text
  - Native title attribute used only as an extra hint, when the information is also in visible text
Exceptions:
  - Redundant hints
Full procedure and acceptance criteria: `qualityguard rules explain UI-OVL-008`

## UI-OVL-009 Toast messages are readable and in context
informational | recommendation | fix risk low | autofix conditional | requires: none
Intent: Keep messages short and non-overlapping.
Checks:
  - Check message length
  - Test stacking
Mode: ai-assisted. Look in: Toast and snackbar text: Toast.makeText, SnackBar content, toast(, notify( calls in **/*.kt, **/*.dart, **/*.swift, **/*.tsx | Stacking and placement: SnackBarBehavior, gravity, position, offset, queue or limit options in the toast library configuration
FAIL when:
  - Toast text is long enough to need scrolling or is truncated
  - A toast covers a primary control and blocks its use
  - Toast text hides the reason for a failure (cut off or too brief to read) and no persistent copy of the message exists
PASS/ACCEPT when:
  - Messages are short, do not cover primary controls and do not stack without limit
  - Short toast that names the outcome, with a link or detail screen for the full error text
  - Toast whose message fits on one or two lines at the largest supported text size
  - Confirmation toast for a successful action with no failure reason to convey
Exceptions:
  - Platform prompts
Full procedure and acceptance criteria: `qualityguard rules explain UI-OVL-009`

## UI-TXT-001 Dialog and sheet content stays reachable when taller than the screen
high | conditional | fix risk low | autofix none | requires: none | confirm: The app shows dialogs or bottom sheets with long or variable content
Intent: Keep dialog and sheet actions reachable when text grows or the screen is short.
Checks:
  - Find dialogs and bottom sheets whose body holds long text or variable content
  - Check whether the body scrolls and whether the action buttons stay reachable
  - Check the sheet's height policy (isScrollControlled, detents, max-height) on short screens
Mode: ai-assisted. Look in: Flutter: AlertDialog content Column without SingleChildScrollView, showDialog, showModalBottomSheet without isScrollControlled, DraggableScrollableSheet in lib/**/*.dart | SwiftUI: .alert or .sheet with long body and no ScrollView, presentationDetents in **/*.swift | Compose: AlertDialog text without verticalScroll, ModalBottomSheet content without scrolling in **/*.kt | Web: dialog or modal element without max-height and overflow: auto in **/*.css, **/*.tsx
FAIL when:
  - A dialog or bottom sheet holds a long body in a non-scrollable column, so its action buttons fall outside the visible area
  - A modal sheet taller than the screen cuts off its confirm button with no scroll
PASS/ACCEPT when:
  - Long dialog and sheet content scrolls and every action remains reachable
  - Dialog body in a scroll view with the actions visible or pinned
  - Sheet using a fraction height with an internal scroll and a reachable close control
Runtime check: On a short screen and at the largest text size, open each dialog and sheet with the longest body. Confirm the body scrolls and every button is reachable.
Exceptions:
  - Dialogs with a fixed short message that cannot exceed the viewport
Full procedure and acceptance criteria: `qualityguard rules explain UI-TXT-001`

## UX-INT-005 Consecutive snackbars do not hide important messages
medium | conditional | fix risk low | autofix none | requires: none | confirm: The app shows snackbars or toasts for user actions
Intent: Stop a later success or info message from replacing an earlier error before the user has read it.
Checks:
  - Find code paths that show several snackbars or toasts in quick succession
  - Check whether a new message replaces the previous one (hideCurrentSnackBar, toast reset)
  - Check whether an error message has a persistent copy
Mode: ai-assisted. Look in: Flutter: ScaffoldMessenger.showSnackBar called twice in a row, hideCurrentSnackBar before show, SnackBar duration: in lib/**/*.dart | Android: Snackbar.make called in succession, SnackbarHostState.showSnackbar from coroutines in **/*.kt | Web: toast libraries called in succession with autoClose or duration options in **/*.tsx
FAIL when:
  - A success snackbar shown right after a failed action replaces the error before the user reads it, and the error has no persistent copy
  - Several snackbars are shown with short durations so an error from an earlier step cannot be read
PASS/ACCEPT when:
  - Error messages remain readable after later messages and are kept until acted on or dismissed
  - Queue that keeps error messages in order and shows each long enough
  - Persistent inline error that stays until dismissed or fixed
Runtime check: Trigger a failed action, then a successful action within two seconds. Confirm the error text is still readable or persisted after the success message appears.
Exceptions:
  - Messages that are repeats of the same outcome
Full procedure and acceptance criteria: `qualityguard rules explain UX-INT-005`

## MSG-CLR-002 User-facing messages avoid internal jargon and blame-free wording
medium | recommendation | fix risk low | autofix none | requires: none
Intent: Messages built from internal terms such as token, payload, null, schema or 'invalid state' are unreadable to users and often blame them for an app problem.
Checks:
  - Collect user-visible error, warning and status strings from localization files and literal strings in dialogs, snackbars and toasts
  - Flag strings containing developer vocabulary: token, payload, null, undefined, schema, 'invalid state', 'unexpected', 'something went wrong' without a next step
  - Check the wording does not state that the user caused a server fault
Mode: ai-assisted. Look in: "**/*.{arb,json,strings,xml,yaml,dart,ts,tsx,js,jsx,swift,kt}" | Identifiers: SnackBar, showToast, Alert, Toast, ScaffoldMessenger, Text(, errorMessage, toast.error
FAIL when:
  - Snackbar reads 'Invalid payload: null user_id' to a customer
  - Dialog says 'You entered an invalid token' when the stored session expired
PASS/ACCEPT when:
  - User-facing text is plain, specific and paired with a way forward
  - Plain message with a retry or support path
  - Developer-only log text not shown to users
Exceptions:
  - Developer-facing tools and debug screens clearly restricted to developers
Full procedure and acceptance criteria: `qualityguard rules explain MSG-CLR-002`

## MSG-CLR-003 Success and confirmation text states what was saved and what happens next
low | recommendation | fix risk low | autofix none | requires: none
Intent: A generic 'Done' after a purchase or submission leaves users unsure what changed or where to find it.
Checks:
  - Find success messages after saves, submissions, purchases, invitations and sends
  - Check the message names the object and the outcome
  - Check where the outcome is pending review or processing, the message says so instead of implying completion
Mode: ai-assisted. Look in: "**/*.{arb,json,strings,xml,dart,ts,tsx,js,jsx,swift,kt}" | Identifiers: showSuccess, toast.success, SnackBar, Saved, Success, Submitted, Thanks, Done
FAIL when:
  - 'Done' appears after a submitted refund request that is still awaiting review
  - 'Saved' appears for a draft that was only held locally and failed to sync
PASS/ACCEPT when:
  - Confirmation names the outcome and states when the outcome is pending
  - Named success with pending note
  - Visible result on screen that makes a bare confirmation sufficient
Exceptions:
  - Operations whose outcome is visible on screen and a bare confirmation is clear enough
Full procedure and acceptance criteria: `qualityguard rules explain MSG-CLR-003`
