# ux-form-structure: rule instructions

Generated from the rule registry. Do not edit by hand.

## FRM-STR-001 Persistent labels for inputs
medium | conditional | fix risk low | autofix none | requires: editableTextInput
Intent: Keep field purpose visible after typing starts.
Checks:
  - Check each input has a visible label that stays visible while the user types
  - Check placeholders are used only as examples or hints, not as the only label
  - Check the label is programmatically associated with the field
Mode: ai-assisted. Look in: Dart: InputDecoration labelText, hintText used alone, Semantics label on TextField | Swift: TextField with title or label parameter, Form Section labels, accessibilityLabel | Kotlin/Compose: OutlinedTextField label parameter versus placeholder, contentDescription | Web: label elements with for=, aria-label, aria-labelledby, placeholder-only inputs
FAIL when:
  - Input shows only a placeholder that disappears on entry
  - Input has no label and no accessible name
PASS/ACCEPT when:
  - Every input has a visible label that persists while typing
  - Placeholder text is an example only
  - Floating label that moves above the field and remains visible with text entered
  - Visible label above or beside the field associated with the input
Exceptions:
  - Search fields that have a search icon and an accessible name
  - Single-purpose inline inputs in a table or chat composer where the column header or context provides the label
Full procedure and acceptance criteria: `qualityguard rules explain FRM-STR-001`

## FRM-STR-002 Autofill and autocomplete hints
low | conditional | fix risk low | autofix conditional | requires: editableTextInput
Intent: Enable platform autofill for common data.
Checks:
  - Inspect fields for name, email, phone, street address, postal code, one-time code and password
  - Check autofill hints or autocomplete tokens are set (autofillHints, textContentType, autocomplete attributes, importantForAutofill)
  - Check OTP fields use the one-time-code hint
Mode: ai-assisted. Look in: Dart: autofillHints: [AutofillHints.email, username, password, oneTimeCode, addressCityAndState], AutofillGroup | Swift: .textContentType(.emailAddress, .oneTimeCode, .name, .postalCode), UITextField textContentType | Kotlin/Android: autofillHints, importantForAutofill, AutofillType, Compose contentType | Web: autocomplete="email", "one-time-code", "given-name", "postal-code", "new-password" tokens
FAIL when:
  - Email, name or address field has no autofill hint or autocomplete token
  - OTP field has no one-time-code hint, so the code is not offered by the keyboard
PASS/ACCEPT when:
  - Personal-data fields declare the matching hint or token
  - OTP field declares one-time-code
  - Shared field component that sets the autofill hint from a type parameter
  - Field with autocomplete off for an intentionally non-personal value
Exceptions:
  - Fields for non-personal data such as search queries or project names
Full procedure and acceptance criteria: `qualityguard rules explain FRM-STR-002`

## FRM-STR-003 Appropriate selection controls
informational | recommendation | fix risk moderate | autofix none | requires: editableTextInput
Intent: Use pickers, toggles and segmented controls instead of free text when possible.
Checks:
  - Find free-text fields that collect a value from a bounded set (country, category, date parts, yes or no, size, status)
  - Check whether a picker, toggle, segmented control, dropdown or radio group is used instead
  - Check the replacement control is reachable by assistive technology
Mode: ai-assisted. Look in: Free-text fields named country, state, category, type, status, size, gender, language, currency, yes or no | Controls available: DropdownButtonFormField, CupertinoPicker, Switch, SegmentedButton, Picker, Menu, Select, radio inputs, select elements
FAIL when:
  - Country or category is a free-text field that accepts any string but the app only accepts a fixed list
  - Yes or no is typed into a text field
PASS/ACCEPT when:
  - Bounded values use pickers, toggles or dropdowns with accessible labels
  - Free-entry fields are limited to values that need free text
  - Searchable dropdown for large sets
  - Free-text field with an autocomplete list constrained to valid values
Exceptions:
  - Fields that need free entry, such as names, free-text descriptions or identifiers that the user must type
Full procedure and acceptance criteria: `qualityguard rules explain FRM-STR-003`

## FRM-STR-004 Multi-step form progress is visible
low | conditional | fix risk low | autofix conditional | requires: editableTextInput
Intent: Let users know where they are in a long flow.
Checks:
  - Find multi-step forms, wizards and steppers
  - Check the current step and total step count are visible
  - Check the step state is exposed to assistive technology (announced as step N of M)
Mode: ai-assisted. Look in: Dart: Stepper, PageView with step state, LinearProgressIndicator for steps, Step index variables | Swift: TabView with page style in a wizard, ProgressView for steps, step index state | Kotlin/Compose: HorizontalPager with step state, Stepper components, step counters | Web: step components, aria-current on step lists, Step X of Y text
FAIL when:
  - Multi-step flow shows no step count or position
  - Step indicator is color-only with no text or accessible state
PASS/ACCEPT when:
  - Current and total steps are visible as text
  - Step change is announced or exposed as a live region
  - Stepper with step numbers and an accessible step label
  - Progress bar with a Step 2 of 5 text label
Exceptions:
  - Two-step flows where a count adds no value
Full procedure and acceptance criteria: `qualityguard rules explain FRM-STR-004`

## FRM-STR-005 Back in multi-step form keeps entries
medium | conditional | fix risk moderate | autofix none | requires: editableTextInput
Intent: Do not wipe earlier steps when going back.
Checks:
  - Trace where entries from each step are stored (outer flow controller, shared state, route arguments, or the step widget's own state)
  - Test going back then forward and confirm the values remain
  - Check the screen rebuild or rotation does not reset earlier step values
Mode: ai-assisted. Look in: Dart: PageView with TextEditingController created in step widget initState, flow controller holding form data, Navigator arguments for steps | Swift: multi-step views with @State owned by each step view, shared ObservableObject or @Observable for the flow | Kotlin/Compose: remember in step composables without rememberSaveable, shared ViewModel holding the flow state | Web: step components with local state, router state or URL params, form libraries spanning steps
FAIL when:
  - Going back to step 1 clears the typed name and email
  - Step state is local to a widget that is recreated when the step changes
PASS/ACCEPT when:
  - Values survive back and forward across steps
  - Shared state outlives the step widgets
  - Shared flow state that holds every step's values and restores them into the fields
  - Single form with a page-wide state object that the steps bind to
Runtime check: Fill in step 1 and step 2 of the flow, go back to step 1, confirm the values are still there, go forward again, and confirm the values remain. Then rotate the device or resize the window on step 1 and confirm the values remain.
Exceptions:
  - Sensitive steps such as payment card entry that must be cleared on exit by policy
Full procedure and acceptance criteria: `qualityguard rules explain FRM-STR-005`

## FRM-STR-006 Focus order follows field order
medium | recommendation | fix risk low | autofix conditional | requires: editableTextInput
Intent: Make Next and Tab move through fields predictably.
Checks:
  - Check focus order follows the visual order of fields (FocusTraversalGroup, tabindex, focusOrder, FocusRequester chains, Tab order in the DOM)
  - Check Next or Tab moves focus to the next visible field without skipping hidden or disabled ones incorrectly
  - Check the focus moves into the first field when a form or step opens where that is expected
Mode: ai-assisted. Look in: Dart: FocusNode per field with nextFocus or requestFocus, FocusTraversalGroup, FocusTraversalOrder, onFieldSubmitted | Swift: @FocusState with an enum of fields, .focused, onSubmit moving focus | Kotlin/Compose: FocusRequester per field, moveFocus, focusProperties next, LocalFocusManager | Web: tabindex values greater than zero, DOM order versus visual order (flex order, grid placement), autofocus on the first field
FAIL when:
  - Next moves focus to a field that is visually below the next one
  - Tab order in the web form jumps across the layout due to positive tabindex or CSS order
PASS/ACCEPT when:
  - Focus follows the visual order through all visible fields
  - Hidden or disabled fields are skipped
  - Native layout order with no explicit traversal overrides
  - Explicit focus chain that matches the layout
Exceptions:
  - Single-field screens
Full procedure and acceptance criteria: `qualityguard rules explain FRM-STR-006`

## FRM-STR-007 Date and time entry uses native pickers
informational | optional | fix risk moderate | autofix none | requires: editableTextInput
Intent: Avoid error-prone manual date typing.
Checks:
  - Find date and time fields
  - Check a native or accessible picker is offered and is used by default
  - Check the displayed format follows the device locale
Mode: ai-assisted. Look in: Dart: showDatePicker, showTimePicker, CupertinoDatePicker, DateFormat without locale, TextField for dates | Swift: DatePicker, .datePickerStyle, DateFormatter without locale | Kotlin/Android: MaterialDatePicker, DatePickerDialog, TimePickerDialog, DateTimeFormatter without locale | Web: input type date, time, datetime-local versus free-text date inputs, date libraries
FAIL when:
  - Date entered only as free text with no picker for a near-term date
  - Hard-coded date format such as MM/dd/yyyy shown to all locales
PASS/ACCEPT when:
  - Dates are picked with an accessible picker and formatted per locale
  - Text field with a date mask and a picker button
  - Native date input type on the web
Exceptions:
  - Dates far in the past, such as a birth year, where typing is faster and the picker would be tedious
Full procedure and acceptance criteria: `qualityguard rules explain FRM-STR-007`

## FRM-STR-008 Disabled submit explains the blocker
medium | conditional | fix risk low | autofix conditional | requires: validatedForm
Intent: Avoid a disabled submit button with no visible reason.
Checks:
  - Find submit buttons disabled by form validity (disabled based on isValid, canSubmit, formState or a validator result)
  - Check a visible hint explains what is missing (a message near the button or the field errors)
  - Check the button becomes enabled when the form is valid
Mode: ai-assisted. Look in: Dart: onPressed: isValid ? submit : null on submit buttons, Form key validate result, FormBuilder valid state | Swift: .disabled(!isValid) on submit button, validation state in view model | Kotlin/Compose: enabled = isValid on Button, validation state flows | Web/React: disabled={!isValid} or disabled={!formState.isValid} on submit, form library valid flags
FAIL when:
  - Submit button is disabled and no field, helper text or message explains why
  - Submit stays disabled after the form becomes valid
PASS/ACCEPT when:
  - A visible reason is present whenever submit is disabled by validity
  - Submit enables when the required values are valid
  - Submit enabled and field errors shown after a tap on a disabled-looking control
  - Helper text that lists the missing requirement next to the disabled button
Exceptions:
  - Forms that keep submit enabled and validate on tap, which show errors after the tap
Full procedure and acceptance criteria: `qualityguard rules explain FRM-STR-008`

## FRM-STR-009 Large forms are chunked
informational | optional | fix risk moderate | autofix none | requires: editableTextInput
Intent: Break very long forms into sections or steps.
Checks:
  - Count visible input fields on a single screen
  - Check related fields are grouped under headings or sections
  - Check optional fields are separated from required ones or clearly marked
Mode: ai-assisted. Look in: Long forms: Column or ListView with more than about ten TextField or TextFormField widgets, long form components with many inputs | Grouping: section headers, Text with headline style, Card or Section containers, Form with Section, fieldset and legend
FAIL when:
  - A single screen with a long list of unlabeled, ungrouped fields and no separation of optional fields
  - Required and optional fields are mixed with no marker
PASS/ACCEPT when:
  - Long forms have grouped sections with headings
  - Optional fields are separated or marked
  - Form split into sections with headings and a Next or Continue step
  - Long form with collapsible optional sections
Exceptions:
  - Settings pages where long lists of grouped toggles and fields are the expected pattern
Full procedure and acceptance criteria: `qualityguard rules explain FRM-STR-009`
