# ux-form-validation: rule instructions

Generated from the rule registry. Do not edit by hand.

## FRM-VAL-001 Errors appear next to the offending field
medium | conditional | fix risk low | autofix none | requires: validatedForm
Intent: Help users find and fix the exact field that failed.
Checks:
  - Inspect how validation errors are rendered (field error text, errorText, aria-describedby, FormField error slot)
  - Check each error is shown by or adjacent to the field it describes
  - Check the error text is linked to the field for assistive technology
Mode: ai-assisted. Look in: Dart: TextFormField validator, InputDecoration errorText, FormField errorText, Form autovalidateMode | Swift: validation messages under TextField, accessibility hints on error text, .alert for validation | Kotlin/Compose: OutlinedTextField isError and supportingText, TextField error parameter, semantics error | Web/React: aria-invalid, aria-describedby pointing to error text, errors.field from react-hook-form, Formik ErrorMessage, role alert
FAIL when:
  - Validation errors appear only in a banner at the top with no field association
  - Error text is visual only with no accessible link to the field
PASS/ACCEPT when:
  - Each error renders in or beside its field and is linked for assistive technology
  - Form library error rendered by a shared field component that sets aria-describedby
  - Top-of-form summary that links each message to its field and is announced
Exceptions:
  - Server errors that cannot be mapped to a single field, which appear as a form-level message
Full procedure and acceptance criteria: `qualityguard rules explain FRM-VAL-001`

## FRM-VAL-002 Validation is not premature
low | conditional | fix risk low | autofix conditional | requires: validatedForm
Intent: Avoid red errors before the user has finished typing.
Checks:
  - Check when validation first runs (on change, on blur, on submit, or on field touched)
  - Check pristine fields do not show errors on first render
  - Check a correction clears its error promptly once the value is valid
Mode: ai-assisted. Look in: Dart: autovalidateMode: AutovalidateMode.always versus onUserInteraction, validator on change | Swift: validation on onChange of every keystroke, error state set before user input | Kotlin/Compose: validation in onValueChange producing isError immediately, validation on focus loss | Web/React: mode: onChange or all in react-hook-form, Formik validateOnChange, errors shown before touched
FAIL when:
  - Email field shows Invalid email on the first keystroke before the user finishes
  - Error stays visible after the value is corrected
PASS/ACCEPT when:
  - Validation runs on blur or submit for normal fields and errors clear once valid
  - Pristine fields show no error
  - Validation on blur or on submit with the error cleared on the next valid change
  - Live password strength meter, which is the documented exception
Exceptions:
  - Fields with constraints that need live feedback, such as password strength meters and username availability checks
Full procedure and acceptance criteria: `qualityguard rules explain FRM-VAL-002`

## FRM-VAL-003 Error messages are specific and actionable
medium | conditional | fix risk low | autofix conditional | requires: validatedForm
Intent: Say what is wrong and how to fix it.
Checks:
  - Read each validation message string and the message shown by server-error mapping
  - Check each message states what is wrong and the expected format or range
  - Check messages do not blame the user and do not use generic text such as Invalid input
Mode: ai-assisted. Look in: Validator functions: validator: returning strings, isEmail checks, required messages, error maps | Strings: Invalid input, Invalid value, This field is required, Wrong format, values in .arb, strings.xml, Localizable.strings, i18n JSON
FAIL when:
  - Validator returns Invalid input for every field
  - Message blames the user with wording such as You entered an invalid value
PASS/ACCEPT when:
  - Messages state the expected format or range
  - Messages are neutral and specific per field
  - Please enter an email address like name@example.com
  - Password must be at least 8 characters with one number
  - A generic but understandable failure message for login or submission errors
Exceptions:
  - Messages standardized by a compliance or regulatory requirement, quoted verbatim
Full procedure and acceptance criteria: `qualityguard rules explain FRM-VAL-003`

## FRM-VAL-004 Submit failure moves attention to the first error
medium | recommendation | fix risk moderate | autofix none | requires: validatedForm
Intent: Make sure a failed submit leads the user to the problem.
Checks:
  - Trace the invalid-submit handler from the submit control to the validation call and the focus or scroll it performs
  - Check the first invalid field is scrolled into view and focused
  - Check the error is announced to assistive technology
Mode: ai-assisted. Look in: Dart: Form.validate returning false then no scroll or FocusNode.requestFocus, Scrollable.ensureVisible, GlobalKey currentContext ensureVisible | Swift: ScrollViewReader scrollTo on error, @FocusState set to the first invalid field | Kotlin/Compose: BringIntoViewRequester, FocusRequester.requestFocus on first error, LazyListState.animateScrollToItem | Web/React: element.focus() and scrollIntoView on the first aria-invalid field, setFocus in react-hook-form, role alert or live region
FAIL when:
  - Submit with invalid fields at the bottom of a long form does nothing visible
  - Focus remains on the submit button while the invalid field is off screen
PASS/ACCEPT when:
  - The first invalid field is scrolled into view and focused
  - The error is announced
  - Form library option that focuses the first error
  - Error summary receiving focus with links to each invalid field
Exceptions:
  - Single-field forms where the field is already visible
Full procedure and acceptance criteria: `qualityguard rules explain FRM-VAL-004`

## FRM-VAL-005 Input is preserved after failed submission
high | conditional | fix risk low | autofix conditional | requires: validatedForm
Intent: Never clear user entries when validation or the server rejects them.
Checks:
  - Check submit and validation failure handlers for form reset, controller clear or state rebuild that drops values
  - Inspect whether the form state is rebuilt from an empty model on error
  - Check password and one-time-code fields clear only where security policy requires it
Mode: ai-assisted. Look in: Dart: formKey.currentState.reset(), controller.clear() in catch or error branches, state = initial on failure | Swift: reset of @State bindings in error handlers, model replaced by empty model on failure | Kotlin/Compose: state reset to default on error, ViewModel resetting form fields in onFailure | Web/React: form.reset() in catch, setValues with empty values on error, Formik resetForm in error path
FAIL when:
  - Failed submit calls form reset and all typed values disappear
  - Server error rebuilds the screen from an empty model so the typed text is lost
PASS/ACCEPT when:
  - Values remain visible after any failed submit
  - Clearing happens only for documented security-driven fields
  - Error branch that sets an error message and keeps the field values
  - Password field cleared after a failed sign-in only where the policy in code documents it
Exceptions:
  - Security-driven clearing such as one-time-code fields after too many attempts, or passwords cleared by policy
Full procedure and acceptance criteria: `qualityguard rules explain FRM-VAL-005`

## FRM-VAL-006 Required fields are indicated
low | conditional | fix risk low | autofix conditional | requires: validatedForm
Intent: Tell users which inputs must be filled before they try.
Checks:
  - Inspect labels and helper text for required or optional markers
  - Check the markers are not conveyed by color alone
  - Check the required status is exposed to assistive technology (required attribute, aria-required, Semantics)
Mode: ai-assisted. Look in: Labels: label text containing an asterisk, (optional), Required, Optional, required marker widgets | Accessibility: required attribute, aria-required, Semantics(required), accessibilityRequired, contentDescription with required
FAIL when:
  - Some fields show an asterisk and others show nothing, with no legend and no required semantics
  - Required state is shown only by a red border
PASS/ACCEPT when:
  - Required or optional status is marked in text and exposed to assistive technology
  - One convention is used across the form
  - Optional label on the optional fields only, with a note that others are required
  - Asterisk with a legend explaining it, plus accessible required semantics
Exceptions:
  - Forms where every field is required and that state this once above the form
Full procedure and acceptance criteria: `qualityguard rules explain FRM-VAL-006`

## FRM-VAL-007 Format constraints are shown before input
low | conditional | fix risk low | autofix conditional | requires: editableTextInput
Intent: Show expected formats up front instead of only in errors.
Checks:
  - Find fields with a required format: dates, phone numbers, card numbers, postal codes, IBAN, time, or custom patterns
  - Check a hint, example, mask or format label is visible before the user types
  - Check the hint stays visible while typing, not only in an error message
Mode: ai-assisted. Look in: Dart: TextField with inputFormatters, MaskedTextInputFormatter, helperText or hintText with example format, validator regexes | Swift: formatted text fields, FormatStyle, prompt or helper text under fields | Kotlin/Compose: VisualTransformation, supportingText with example, regex validators | Web/React: input pattern attribute with placeholder example, mask libraries (react-input-mask, imask), helper text elements
FAIL when:
  - Date or phone field has no example, mask or format hint before the first error
  - Format is described only in the error message that appears after submit
PASS/ACCEPT when:
  - Each formatted field shows its expected format before input
  - Mask or formatter enforces the format live
  - Helper text such as Use the format DD.MM.YYYY below the field
  - Input mask that enforces the format while the user types
Exceptions:
  - Free-form fields with no format constraint
Full procedure and acceptance criteria: `qualityguard rules explain FRM-VAL-007`

## FRM-VAL-008 Server validation errors are surfaced
medium | conditional | fix risk moderate | autofix none | requires: httpClient
Intent: Show server-side rejection reasons rather than failing silently.
Checks:
  - Trace the server response on submit: 400, 409, 422 and 4xx bodies with field-level or form-level messages
  - Check the response message reaches a visible UI element on the same screen
  - Check 4xx responses do not end the flow silently
Mode: ai-assisted. Look in: Dart: DioException response.data handling, catch blocks in submit methods that only log, status code checks on responses | Swift: URLSession error decoding, HTTPURLResponse status checks, Result failure handling | Kotlin/Android: HttpException error body parsing, Retrofit Response.isSuccessful branches | Web/React: fetch response.ok checks, axios error.response.data, mutation onError handlers, setError from react-hook-form
FAIL when:
  - Submit returns a 4xx and the form resets with no message
  - Catch branch only logs the error and the screen stays unchanged
PASS/ACCEPT when:
  - Every rejected submit shows a field error or a message the user can act on
  - Raw server internals are not shown
  - Repository that maps 422 field errors to the form and shows a general message for other 4xx responses
  - Global error handler that shows a snackbar with a safe message for every failed submit
  - Server errors caught and shown in an alert or banner region when the failing field cannot be identified reliably
Exceptions:
  - Error responses that expose sensitive internals, which must be replaced by a generic message instead of shown raw
Full procedure and acceptance criteria: `qualityguard rules explain FRM-VAL-008`

## FRM-VAL-009 Password visibility and paste support
low | recommendation | fix risk low | autofix none | requires: editableTextInput
Intent: Support password managers and let users verify what they typed.
Checks:
  - Find password fields (obscureText, SecureField, type=password, PasswordVisualTransformation)
  - Check paste is allowed in the password field
  - Check a show or hide password control exists with an accessible label
Mode: ai-assisted. Look in: Dart: obscureText true with suffixIcon visibility toggle, enableInteractiveSelection false on password field, onPaste blocking | Swift: SecureField with a separate TextField toggle, textContentType .password, paste blocking | Kotlin/Compose: PasswordVisualTransformation, visualTransformation toggle, KeyboardType.Password | Web/React: input type password with toggle button, onPaste preventDefault on password input, aria-label on toggle
FAIL when:
  - Password field calls preventDefault on paste
  - Password field has no show or hide control and the field cannot be verified before submit
PASS/ACCEPT when:
  - Paste works in password fields
  - Visibility toggle exists with an accessible label
  - Platform SecureField or password input that supports paste and its own visibility control
  - Password field with a toggle that announces its state
Exceptions:
  - Password fields with a documented regulatory restriction on paste
Full procedure and acceptance criteria: `qualityguard rules explain FRM-VAL-009`

## FRM-VAL-010 Character limits are communicated
low | conditional | fix risk low | autofix conditional | requires: editableTextInput
Intent: Show counters or limits before users hit a hard stop.
Checks:
  - Find fields with a maximum length (maxLength, maxlength, LengthLimitingTextInputFormatter, counterText, max characters in validators)
  - Check the remaining characters or the limit is visible while typing, or appears before the limit is reached
  - Check pasted text over the limit gives feedback and does not silently truncate without notice
Mode: ai-assisted. Look in: Dart: maxLength on TextField or TextFormField, LengthLimitingTextInputFormatter, counterText, buildCounter | Swift: .onChange truncating to a max length, textField limit in view model | Kotlin/Compose: maxLines and length checks in onValueChange, supportingText with count | Web/React: maxlength attribute, character counter elements, validation with max length in schemas (zod, yup)
FAIL when:
  - Limit is enforced silently and the user cannot see how many characters remain
  - Pasted text is truncated with no feedback
PASS/ACCEPT when:
  - Remaining characters or limit are visible
  - Over-limit paste gives visible feedback
  - Field component with a visible character counter
  - Limit shown in the helper text (Up to 280 characters)
Exceptions:
  - Limits that match natural field lengths such as postal codes, one-time codes or fixed identifiers
Full procedure and acceptance criteria: `qualityguard rules explain FRM-VAL-010`

## UX-TXT-005 Error and validation text is not clipped
medium | conditional | fix risk low | autofix none | requires: validatedForm | confirm: The app displays validation or server error messages to users
Intent: Show error text in full so users learn what went wrong and how to fix it.
Checks:
  - Find error text slots: input helper or error areas, banners, snackbars and inline alerts
  - Check each for a line limit, fixed height or single-line container
  - Check whether a clipped error has an expand, details or copy path
Mode: ai-assisted. Look in: Flutter: InputDecoration errorText with Text maxLines, SnackBar content Text with maxLines, fixed-height Container around error banners in lib/**/*.dart | SwiftUI: Text(error) with lineLimit(1) or fixed frame height in **/*.swift | Compose: Text(errorMessage, maxLines = 1) or fixed-height Surface in **/*.kt; Android TextInputLayout error with ellipsize | Web/React: error element with height, overflow hidden or text-overflow in **/*.tsx, **/*.css
FAIL when:
  - An error message is shown in a single-line or fixed-height container and the hidden part contains the reason or the fix
  - A server or validation string is truncated in a snackbar, banner or helper slot with no expand, detail or copy path
PASS/ACCEPT when:
  - Error text is complete or the full message is reachable from the place where the error appears
  - Inline error that wraps and grows with its text
  - Ellipsized summary with a full error shown through expand, a details link or the field helper area
Runtime check: Trigger the longest validation or server error (about 200 characters) in each form at the largest text size. Confirm the full reason is visible or expandable.
Exceptions:
  - A short summary line where the full error text is shown in the field's helper area
Full procedure and acceptance criteria: `qualityguard rules explain UX-TXT-005`
