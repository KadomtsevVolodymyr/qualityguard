# ux-keyboard-experience: rule instructions

Generated from the rule registry. Do not edit by hand.

## UX-INP-001 Keyboard dismissal on outside interaction
medium | recommendation | fix risk low | autofix conditional | requires: editableTextInput
Intent: Allow users to dismiss the keyboard without losing entered data.
Checks:
  - Verify an appropriate keyboard dismissal mechanism exists for screens with editable text inputs.
Mode: ai-assisted. Look in: Dart: TextField, TextFormField, TextEditor with a Scaffold body; onTapOutside, FocusScope.of(context).unfocus, FocusManager, keyboardDismissBehavior on ScrollView | Swift/SwiftUI: TextField, TextEditor, @FocusState, scrollDismissesKeyboard, resignFirstResponder, tap gesture on the root view | Kotlin/Compose: OutlinedTextField, BasicTextField, LocalFocusManager.clearFocus, pointerInput tap handler on the root; Android Views: EditText, hideSoftInputFromWindow | Web/React: input and textarea, blur() on outside click, document-level pointerdown listeners, onBlur handlers | React Native: TextInput, Keyboard.dismiss, TouchableWithoutFeedback, keyboardShouldPersistTaps on ScrollView
FAIL when:
  - Screen with a text input has no outside-tap focus release and no keyboard dismiss mode on its scroll view, and no shared wrapper provides one
  - Tap-away handler calls submit or clears the input text
  - Opaque tap-away overlay or GestureDetector blocks taps on buttons or scrolling
PASS/ACCEPT when:
  - Outside tap releases focus through a handler on the screen, its scaffold or the scroll view dismiss mode
  - Entered text is unchanged after dismissal and the dismissal handler contains no submit call
  - keyboardDismissBehavior onDrag or scrollDismissesKeyboard interactively on the scroll view that contains the field
  - Tap-outside handler in a shared scaffold or base screen that unfocuses the active field
  - Visible Done or Close control in a keyboard accessory view that dismisses the keyboard
Runtime check: Open the screen, focus a text field, tap an empty area outside the field: the keyboard closes and the typed text remains. Then tap a button and scroll the content; both still respond.
Exceptions:
  - Chat composers and other intentionally persistent inputs.
Full procedure and acceptance criteria: `qualityguard rules explain UX-INP-001`

## UX-INP-002 Keyboard does not obscure focused input
medium | conditional | fix risk low | autofix conditional | requires: editableTextInput
Intent: Keep the focused input visible while the keyboard is open.
Checks:
  - Find screens with editable inputs near the bottom of the viewport
  - Check the layout reacts to the keyboard inset (resizeToAvoidBottomInset, MediaQuery viewInsets, adjustResize, KeyboardAvoidingView, scroll-into-view on focus)
  - Check the primary action remains reachable by scrolling while the keyboard is open
Mode: ai-assisted. Look in: Dart: Scaffold resizeToAvoidBottomInset, MediaQuery.viewInsets.bottom, SingleChildScrollView with reverse or padding, Form in ListView, KeyboardAvoidingView equivalents | Swift: ScrollView with keyboard avoidance, .ignoresSafeArea(.keyboard) overrides, UIKeyboardWillShowNotification handlers, IQKeyboardManager | Kotlin/Android: android:windowSoftInputMode, WindowInsets.ime, imePadding, adjustResize, Modifier.imePadding | Web: position fixed bottom bars, 100vh layouts, visualViewport resize handling, scrollIntoView on focus
FAIL when:
  - Fixed bottom button or input is covered by the keyboard with no scroll or resize
  - Screen with inputs in a non-scrolling Column and resizeToAvoidBottomInset false
PASS/ACCEPT when:
  - Screen resizes or scrolls so the focused input and primary action stay visible with the keyboard open
  - Keyboard inset is read from the platform (viewInsets, WindowInsets.ime, keyboard notifications) rather than hard-coded
  - Scaffold with resizeToAvoidBottomInset true and a scrollable body
  - Full-screen input designed to sit above the keyboard with its own inset padding
  - Chat composers that pin to the keyboard by design
Runtime check: On a small screen (iPhone SE class or a 360dp-wide Android emulator), open the form, focus the lowest input and keep the keyboard open. Confirm the focused input and the primary action are visible or scrollable into view, and the layout returns to normal after the keyboard closes.
Exceptions:
  - Full-screen non-scrolling inputs designed to sit above the keyboard.
Full procedure and acceptance criteria: `qualityguard rules explain UX-INP-002`

## UX-INP-003 Keyboard type matches expected input
low | recommendation | fix risk trivial | autofix conditional | requires: editableTextInput
Intent: Present the keyboard layout that fits the expected value, such as email or numeric.
Checks:
  - Verify email, phone, numeric and URL fields declare a matching keyboard type.
Mode: ai-assisted. Look in: Dart: TextField or TextFormField with keyboardType, TextInputType.emailAddress, .phone, .number, .url, autofillHints | Swift: .keyboardType, .textContentType, UITextField keyboardType, textContentType | Kotlin/Android: inputType, android:inputType, KeyboardOptions(keyboardType), autofillHints, importantForAutofill | Web: input type attributes (email, tel, number, url), inputmode, autocomplete tokens
FAIL when:
  - Email field with the default text keyboard and no email keyboard or type
  - Phone or numeric field with a full text keyboard and no numeric or phone type
PASS/ACCEPT when:
  - Email, phone, numeric and URL fields declare the matching keyboard type and autofill hint
  - Mixed identifier fields keep the general keyboard
  - Shared field component that sets the keyboard type from a parameter the caller passes
  - Input with inputmode numeric on a text type when the value can contain separators
Exceptions:
  - Fields that accept mixed identifiers such as username-or-email.
Full procedure and acceptance criteria: `qualityguard rules explain UX-INP-003`

## UX-INP-004 Duplicate submission protection
medium | conditional | fix risk low | autofix none | requires: editableTextInput
Intent: Prevent a repeated tap from submitting the same form twice.
Checks:
  - Find submit handlers for forms and text-entry actions
  - Check the handler ignores repeat activations while a request is pending (pending flag, disabled control, or in-flight guard)
  - Check a failed request re-enables submission and keeps the entered data
Mode: ai-assisted. Look in: Dart: onPressed on ElevatedButton or FilledButton that calls an async submit, _isSubmitting or isLoading flags, Form.validate followed by a repository call | Swift: Button action with Task or async call, @State isSubmitting, .disabled modifier on submit | Kotlin/Compose: onClick launching a coroutine, isLoading state, Button enabled parameter | Web/React: onSubmit or onClick async handlers, isSubmitting from react-hook-form or Formik, disabled attribute on submit button | Idempotency: Idempotency-Key header, request keys, server-side dedupe on the endpoint
FAIL when:
  - Submit handler starts an async request with no pending state, so repeated taps issue several requests
  - Pending flag is set after an await, so a second tap can start a second request
  - Failure branch resets the form fields or leaves the control permanently disabled
PASS/ACCEPT when:
  - Pending state is set before the request and the control is disabled or ignores taps until completion
  - Failure path restores the control and keeps the entered values
  - isSubmitting or isLoading flag that disables the submit control before the request and is cleared in finally
  - Submission guarded by a single in-flight future or a mutex-style lock
  - Server-side idempotency key that makes a repeated request a no-op
Runtime check: On a form, throttle the network to a slow profile (at least 2 seconds per request), tap the submit control three times quickly, and inspect the network log. Pass when exactly one request is sent and the control shows a pending state. Then force a failure and confirm the control re-enables and the field values remain.
Exceptions:
  - Intentionally repeatable actions such as adding multiple items to a list
  - Idempotent endpoints where repeated submission is safe and the server dedupes it by a key
Full procedure and acceptance criteria: `qualityguard rules explain UX-INP-004`
