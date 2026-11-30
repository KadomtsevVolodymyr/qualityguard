# ux-input-ergonomics: rule instructions

Generated from the rule registry. Do not edit by hand.

## UX-INP-006 Keyboard action key matches intent
low | conditional | fix risk low | autofix conditional | requires: none
Intent: Show Next, Search, Send or Done appropriately.
Checks:
  - Read the action key (textInputAction, returnKeyType, imeOptions, enterKeyHint, keyboardType, onKeyDown Enter) on each single-line field
  - Check the action key matches the next step: Next when another field follows, Search for search, Send or Done for the last field or submit
  - Check multi-line fields keep Return as a line break
Mode: ai-assisted. Look in: Dart: textInputAction: TextInputAction.next, done, search, send, go; onFieldSubmitted; FocusNode.nextFocus | Swift: .submitLabel, .onSubmit, returnKeyType, UITextField returnKeyType | Kotlin/Compose: ImeAction.Next, ImeAction.Done, KeyboardActions; Android Views: android:imeOptions, android:imeActionLabel | Web: enterkeyhint attribute, onKeyDown Enter handlers, form submit on Enter
FAIL when:
  - Non-final field shows Done so the user cannot move to the next field with the keyboard
  - Search field shows Return with no search action bound
PASS/ACCEPT when:
  - Action keys follow field order and the last field's key triggers submit or done
  - Multi-line fields keep Return as line break
  - Next on every field before the last, Done on the last field with a submit handler
  - Search key on a search field that runs the search
Exceptions:
  - Multi-line text areas where Return inserts a line break
Full procedure and acceptance criteria: `qualityguard rules explain UX-INP-006`

## UX-INP-007 Autocorrect and capitalization suit field type
low | conditional | fix risk low | autofix conditional | requires: none
Intent: Disable autocorrect for emails and codes.
Checks:
  - Find fields for email, username, URL, code, password and identifiers
  - Check autocorrect, autocapitalization and smart punctuation settings against the field type
  - Check free-text fields are left with default behavior
Mode: ai-assisted. Look in: Dart: autocorrect: false, enableSuggestions: false, textCapitalization: TextCapitalization.none, obscureText | Swift: .autocorrectionDisabled, .textInputAutocapitalization(.never), autocapitalizationType, spellCheckingType | Kotlin/Android: android:inputType textEmailAddress or textNoSuggestions, autoCorrect flags, KeyboardOptions(capitalization) | Web: autocapitalize, autocorrect, spellcheck attributes
FAIL when:
  - Email or username field with autocorrect and auto-capitalization on
  - Code or URL field with auto-capitalization that changes the entered value
PASS/ACCEPT when:
  - Identifier and code fields disable correction and capitalization
  - Free-text fields keep defaults
  - Email input type that the platform already treats as non-correcting
  - Shared field that sets the settings from a content-type parameter
Exceptions:
  - Free-text fields such as notes and messages
Full procedure and acceptance criteria: `qualityguard rules explain UX-INP-007`

## UX-INP-008 Clear control for long text entries
informational | optional | fix risk low | autofix conditional | requires: none
Intent: Offer easy clear for search fields.
Checks:
  - Find search fields and long single-line text fields
  - Check a clear control appears when the field has text
  - Check the clear control has an accessible label and is large enough to tap
Mode: ai-assisted. Look in: Dart: TextField with suffixIcon, InputDecoration suffixIcon, SearchBar, clear icon handling with controller.clear() | Swift: .searchable, UISearchBar, clear button mode whileEditing | Kotlin/Compose: OutlinedTextField trailingIcon with Icons.Default.Close, SearchView | Web: input type search, ::-webkit-search-cancel-button, custom clear buttons
FAIL when:
  - Search field with text has no clear control and no native clear
  - Clear icon button with no accessible name
PASS/ACCEPT when:
  - Search field shows a clear control when non-empty and the control clears the value
  - Clear control has an accessible name
  - Native search bar with a built-in clear button
  - Input type search where the browser shows its own clear control
Exceptions:
  - Short fields such as a single digit code
  - Platform search bars that provide a built-in clear control
Full procedure and acceptance criteria: `qualityguard rules explain UX-INP-008`

## UX-INP-009 Paste and selection not disabled
medium | conditional | fix risk low | autofix none | requires: none
Intent: Do not block paste or selection.
Checks:
  - Search for input handlers that block paste, selection or context menus (onPaste preventDefault, canPaste false, disabled context menu, enableInteractiveSelection false, custom key handlers)
  - Check blocking is limited to fields that genuinely require it
  - Check selection of existing text still works
Mode: ai-assisted. Look in: Web: onPaste with preventDefault, oncopy and oncut blockers, user-select none on inputs, pattern-based restrictions in onKeyDown | Dart: enableInteractiveSelection: false, contextMenuBuilder overrides, onPaste handling in custom text widgets | Swift: .disableAutocorrection, textField paste overrides, canPerformAction returning false for paste | Kotlin/Android: setCustomSelectionActionModeCallback that removes paste, inputType textVisiblePassword overrides, OnLongClickListener blocking selection
FAIL when:
  - onPaste calls preventDefault on a general text or email field
  - enableInteractiveSelection false on a general editable field
PASS/ACCEPT when:
  - Paste, selection and context menu work on general editable fields
  - Any blocker is limited to a documented restricted field
  - Paste blocked on a one-time code field that is designed for typed entry
  - Input that restricts characters after paste rather than blocking paste
Exceptions:
  - Regulated fields where paste is restricted by policy, documented in the code
Full procedure and acceptance criteria: `qualityguard rules explain UX-INP-009`

## UX-INP-010 Input lag and cursor jump
medium | recommendation | fix risk moderate | autofix none | requires: none
Intent: Controlled inputs must not reset cursor.
Checks:
  - Find controlled inputs whose value is reset or reassigned on every change (value and onChange with normalization, setState on each keystroke, programmatic value assignment)
  - Check mid-text edits keep the caret where the user placed it
  - Check any input formatting or masking preserves the cursor position
Mode: ai-assisted. Look in: React/web: controlled input value={state} with onChange that sets a transformed value, input masks, react-number-format, setSelectionRange | Dart: TextEditingController text reassignment inside onChanged, TextInputFormatter, controller.value = ... in listeners | Swift: binding that rewrites text on every change, UITextField text set in editingChanged | Kotlin/Compose: TextFieldValue or String state rewritten in onValueChange, VisualTransformation
FAIL when:
  - Controlled input rewrites its value on every keystroke with no caret restoration, so the caret jumps to the end
  - Uppercasing or trimming in onChange with no selection handling
PASS/ACCEPT when:
  - Input rewrites happen only on blur or submit, or they restore the caret
  - Formatter sets the selection from the edit position
  - Formatting applied on blur or submit only
  - Formatter that computes the new caret position from the old selection
Runtime check: Open the field, place the caret in the middle of a value that contains formatting or uppercase conversion, type a character, and confirm the caret stays after the inserted character. Fail if it jumps to the end of the field.
Exceptions:
  - Framework-managed inputs that keep selection by default when their value is not rewritten
Full procedure and acceptance criteria: `qualityguard rules explain UX-INP-010`

## UX-INP-011 Search input is debounced and shows state
low | conditional | fix risk low | autofix conditional | requires: none
Intent: Avoid flicker and request flood.
Checks:
  - Find search inputs that trigger a request or filter on every keystroke
  - Check requests are debounced or throttled and stale responses are discarded
  - Check a visible loading or empty indicator appears while the search runs
Mode: ai-assisted. Look in: Dart: onChanged on a search TextField calling a repository, Timer debounce, rxdart debounceTime, stream switchMap | Swift: .searchable with onChange of text, Combine debounce, Task cancellation on new query | Kotlin/Compose: snapshotFlow with debounce, LaunchedEffect keyed on query, Flow.debounce | Web/React: useDebounce, lodash debounce, onChange with fetch, AbortController on new query, react-query keepPreviousData
FAIL when:
  - A network request is sent on each keystroke with no debounce
  - Earlier responses can overwrite results from a newer query
PASS/ACCEPT when:
  - Requests are debounced or throttled, the previous request is cancelled or ignored, and a loading state is shown
  - Search that submits only on Enter or a search button
  - Debounce interval set in a shared search hook
Exceptions:
  - Local search over an in-memory list that completes synchronously
Full procedure and acceptance criteria: `qualityguard rules explain UX-INP-011`

## UX-TXT-013 Multi-line entries stay visible while editing
low | conditional | fix risk low | autofix none | requires: editableTextInput | confirm: The app has fields where users type multi-sentence text
Intent: Let users review what they typed in notes, messages and addresses, not only the first visible line.
Checks:
  - Find free-text fields (notes, messages, addresses, descriptions) and their line settings
  - Check for single-line settings on fields that take multi-sentence input
  - Check whether a fixed-row textarea without auto-grow hides typed lines
Mode: ai-assisted. Look in: Flutter: TextField or TextFormField with maxLines: 1 or no maxLines on note, message or address fields in lib/**/*.dart; minLines usage | SwiftUI: TextField without axis: .vertical for notes, or TextEditor with fixed frame height in **/*.swift | Compose: OutlinedTextField or BasicTextField with singleLine = true for notes in **/*.kt | Web: input type text for multi-sentence fields, textarea with fixed rows and resize: none in **/*.tsx, **/*.html
FAIL when:
  - A free-text note, message or address field is single-line with no wrap, so typed text scrolls out of view and the user cannot review what they typed
  - A textarea with fixed rows and no auto-grow or scroll hides lines the user has typed
PASS/ACCEPT when:
  - Multi-sentence fields show their full entry while editing or offer a review step
  - Single-line field for names, codes and search terms
  - Multi-line field with auto-grow or scroll, plus a review step before submit
Runtime check: Type a 300-character note into each free-text field. Confirm the whole entry is reviewable while editing.
Exceptions:
  - Short values such as names, codes and search terms where a single line is intended
Full procedure and acceptance criteria: `qualityguard rules explain UX-TXT-013`

## UX-INT-002 Web text inputs do not trigger zoom or layout shift on focus
low | recommendation | fix risk low | autofix conditional | requires: editableTextInput, webUi | confirm: The web app has text inputs that users use on mobile
Intent: Stop mobile browsers from zooming into small text inputs, which shifts the page under the user.
Checks:
  - Find input, textarea and select font-size declarations on mobile breakpoints
  - Check for a viewport meta tag that also limits zoom in the same page
  - Check whether the font size is below 16 px on the element that receives focus
Mode: ai-assisted. Look in: CSS: font-size on input, textarea, select in **/*.css, **/*.scss, styled-components or CSS modules | Tailwind: text-sm, text-xs or text-[13px] classes on input, textarea or select in **/*.tsx | HTML: meta name=viewport in index.html or layout files
FAIL when:
  - An input on mobile has font-size below 16 px, so iOS Safari zooms the page on focus and the layout jumps
PASS/ACCEPT when:
  - Mobile inputs are 16 px or larger and focusing an input does not shift the page
  - Input font-size of 16 px or larger on mobile breakpoints
  - Input with a smaller size on a desktop-only breakpoint
Runtime check: On an iOS Safari or Android Chrome emulator at 390 px width, focus each text input on a mobile form. Confirm the page does not zoom or shift.
Exceptions:
  - Inputs that are desktop-only
Full procedure and acceptance criteria: `qualityguard rules explain UX-INT-002`

## UX-INT-009 Number and amount inputs follow the locale's separators
medium | conditional | fix risk moderate | autofix none | requires: editableTextInput | confirm: The app accepts amounts, prices or quantities typed by users
Intent: Parse amounts with the user's decimal and grouping separators so the stored value equals what the user typed.
Checks:
  - Find amount, quantity and price input fields and their keyboard type
  - Find how the raw string is parsed (locale-aware parser or stripping separators)
  - Check whether a decimal comma or a grouping separator is misread
Mode: ai-assisted. Look in: Flutter: TextInputType.numberWithOptions(decimal: true), double.parse, int.parse, replaceAll(',', '.') on amount text in lib/**/*.dart | SwiftUI: Double(text) or TextField with keyboardType(.decimalPad) and no formatter in **/*.swift | Compose: String.toDoubleOrNull() on raw field text, KeyboardType.Decimal in **/*.kt | Web: parseFloat on input value, input type=number with locale display, Intl.NumberFormat usage in **/*.tsx
FAIL when:
  - An amount field parses with the period only, so 1,50 is stored as 150 or 1.5 is read as 15 in a decimal-comma locale
  - A parsing call strips separators from the raw string and silently changes the value
PASS/ACCEPT when:
  - Stored and displayed amounts match the typed value in every supported locale
  - Locale-aware parser with a decimal keypad
  - Integer-only quantity field with a numeric keypad
Runtime check: Set a locale with a decimal comma and enter 1,50 and 1 234,50 in each amount field. Confirm the stored and displayed values equal the intended amounts.
Exceptions:
  - Integer-only fields where decimals are invalid
Full procedure and acceptance criteria: `qualityguard rules explain UX-INT-009`
