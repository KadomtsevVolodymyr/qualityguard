# ux-destructive-actions: rule instructions

Generated from the rule registry. Do not edit by hand.

## UX-DST-001 Confirmation for irreversible deletion
high | conditional | fix risk low | autofix conditional | requires: none | confirm: The app lets users delete, remove or clear data (local or server-side)
Intent: Prevent accidental permanent data loss.
Checks:
  - Find delete, remove, clear, empty-trash and reset actions that make data unrecoverable
  - Check each permanent action requires an explicit confirmation or offers undo before the data is gone
  - Check the confirmation text names the item, or the item count, being deleted
Mode: ai-assisted. Look in: Dart: onPressed or onTap next to delete, remove or clear; showDialog, AlertDialog, CupertinoAlertDialog, showModalBottomSheet; Dismissible onDismissed | Swift: Button with role .destructive, .onDelete, confirmationDialog, UIAlertController with .destructive style, context menu delete actions | Kotlin/Compose: onDelete, deleteItem, AlertDialog, SwipeToDismissBox; Android Views: AlertDialog.Builder, setPositiveButton | Web/React: onDelete, DELETE fetch or axios calls, window.confirm, Modal or Dialog components, useMutation with delete keys | Data layer: repository or DAO delete methods, DELETE routes in server handlers, file deletion calls
FAIL when:
  - A tap on a delete control calls the repository or DELETE endpoint directly with no dialog, sheet or undo
  - A confirmation exists but its title and body never name the item or its count
  - Clear-all or reset calls data removal without any confirmation on that path
PASS/ACCEPT when:
  - Every permanent delete path passes through a confirmation or undo step before the destructive call
  - Confirmation text includes the item name, a count or the data category being removed
  - Undo snackbar or toast that restores the removed item within its visible window, with the delete deferred until the window closes
  - Delete of an entry that the app keeps in a trash or archive with a restore action
  - Platform-supplied destructive alert or AlertDialog whose title names the item
Exceptions:
  - Items already recoverable from a trash, archive or soft-delete with a visible restore action
  - Deletion of unsaved drafts that exist only in memory
Full procedure and acceptance criteria: `qualityguard rules explain UX-DST-001`

## UX-DST-002 Undo as alternative to confirmation
informational | recommendation | fix risk moderate | autofix none | requires: none
Intent: Prefer undo for frequent, low-risk deletions to avoid dialog fatigue.
Checks:
  - Identify high-frequency, low-risk removals such as swipe-to-dismiss, remove-from-list, unfavorite and clear-one-notification
  - Check whether those removals offer undo instead of, or before, a confirmation dialog
  - Check the undo window is not shorter than the platform default snackbar duration
Mode: ai-assisted. Look in: Dart: Dismissible with onDismissed, ScaffoldMessenger.showSnackBar with SnackBarAction, removeAt or remove on list state | Swift: .swipeActions with delete, UIContextualAction, Snackbar-like toast helpers, undoManager | Kotlin/Compose: SwipeToDismissBox, Snackbar with action, undo handlers; Android Views: Snackbar.make with setAction | Web/React: toast or snackbar components with an action, optimistic removal followed by a timer
FAIL when:
  - A frequent swipe-delete or remove action removes data immediately with no undo and no confirmation
  - An Undo action is shown but it does not restore the underlying data
  - The undo window is set below the platform default snackbar duration
PASS/ACCEPT when:
  - Frequent removals show Undo with a window at least as long as the platform default
  - Undo restores the item in its original position with its data
  - Confirmation dialog for rare or high-stakes removals, which is the intended pattern for those items
  - Removal that cannot be reversed technically and states that clearly before the action
Exceptions:
  - Removals that cannot be reversed technically
Full procedure and acceptance criteria: `qualityguard rules explain UX-DST-002`

## UX-DST-003 Destructive action label states the outcome
medium | conditional | fix risk low | autofix conditional | requires: none
Intent: Make the confirm button describe what will happen.
Checks:
  - Read the confirm button label in every destructive dialog, alert and sheet
  - Flag generic labels such as OK, Yes, Confirm or Continue that do not name the action
  - Check a Cancel action exists next to the destructive action
Mode: ai-assisted. Look in: Dart: AlertDialog, CupertinoAlertDialog, showDialog, actions: [TextButton(...)], .arb localization keys | Swift: Alert, confirmationDialog, UIAlertAction with .destructive, Localizable.strings | Kotlin/Android: AlertDialog.Builder, setPositiveButton, MaterialAlertDialogBuilder, strings.xml | Web/React: Dialog or Modal components with a confirm button, window.confirm, i18n keys (i18next, react-intl)
FAIL when:
  - Destructive confirmation button reads OK, Yes or Confirm with no verb or object
  - Destructive dialog has no Cancel or dismiss action
PASS/ACCEPT when:
  - Destructive button text is a verb plus object (after resolving localization) and a Cancel action sits beside it
  - Each destructive dialog reached from the code uses a label naming its action
  - Label such as Delete, Remove, Discard or Sign out, optionally with the object name
  - Platform system dialog with system-defined labels (for example permission prompts) that the app does not own
Exceptions:
  - Platform-supplied system dialogs whose labels the app does not control
  - Single-button informational alerts that are not confirmations
Full procedure and acceptance criteria: `qualityguard rules explain UX-DST-003`

## UX-DST-004 Destructive option is not the default
medium | conditional | fix risk low | autofix conditional | requires: none
Intent: Avoid destructive focus and primary styling on confirmation dialogs.
Checks:
  - Identify which button receives default focus or is the default action in each destructive confirmation
  - Check Enter, Return or Space on the focused dialog does not confirm the destructive action unless the user moved focus to it
  - Check the Cancel or safe option is reachable and styled as the default where the platform defines it
Mode: ai-assisted. Look in: Dart: autofocus: true on a button inside a dialog, FocusNode.requestFocus in dialog initState, showDialog actions | Swift: UIAlertAction with .destructive, preferredAction on UIAlertController, .alert with role .cancel and .destructive buttons | Kotlin/Android: AlertDialog.Builder setPositiveButton with destructive text, requestFocus on a dialog button, MaterialAlertDialogBuilder | Web/React: autoFocus on a button in a Dialog, focus() on confirm in useEffect, role alertdialog with initial focus
FAIL when:
  - Destructive button has autoFocus or requestFocus and no safe option is focused
  - Destructive button is the preferredAction or default action with Cancel not offered as default
PASS/ACCEPT when:
  - Initial focus or default action is Cancel or the safe option
  - Destructive button is the explicit non-default option with destructive styling
  - Platform dialog where the cancel role is assigned and the destructive action carries the destructive role
  - Focus set to the safe action by a shared dialog component that is shown to set it
Exceptions:
  - Dialogs where cancellation itself is destructive, such as discarding unsaved work that the user explicitly chose to keep
  - Single-action error dialogs that have no destructive option
Full procedure and acceptance criteria: `qualityguard rules explain UX-DST-004`

## UX-DST-005 Account and data deletion is multi-step and informative
high | conditional | fix risk moderate | autofix none | requires: userAuthentication | confirm: The app offers in-app account or user-data deletion
Intent: Make account deletion consequences clear before it happens.
Checks:
  - Locate the account or data deletion entry point and every screen it passes through
  - Check the flow states what will be removed (data categories, linked items, subscriptions or recovery window) before the final step
  - Check an explicit confirmation step precedes the deletion request
Mode: ai-assisted. Look in: Identifiers: deleteAccount, delete_account, removeAccount, accountDeletion, DeleteAccount, deleteUser, /account or /user DELETE routes | Screens and strings: delete account, close account, delete my data, Settings or Profile screens with danger zones | Dart, Swift, Kotlin, React and server handlers that call the delete endpoint or the auth provider user delete API (Firebase, Supabase, Appwrite)
FAIL when:
  - The delete-account endpoint or auth delete API is called from a single tap with no confirmation
  - The confirmation step does not describe what will be removed or what becomes unrecoverable
PASS/ACCEPT when:
  - A review screen lists removed data and consequences, followed by an explicit confirm step before the request
  - Scheduled or delayed deletion is described with its effective date
  - Multi-step flow with a review screen and a confirm action that states the consequences
  - Deletion handled by a web flow that presents the same consequences and confirmation (read the web page text to confirm)
Exceptions:
  - Apps without accounts
  - Account deletion performed only through a web flow that states the same consequences
Full procedure and acceptance criteria: `qualityguard rules explain UX-DST-005`

## UX-DST-006 Dangerous actions are visually separated
low | recommendation | fix risk low | autofix conditional | requires: none
Intent: Reduce mis-taps next to destructive controls.
Checks:
  - Inspect spacing and grouping between destructive controls and the frequent safe actions beside them
  - Check the destructive control is not the nearest tap target to a frequent action
  - Check destructive controls meet the platform minimum target size (44x44 pt on iOS, 48x48 dp on Android)
Mode: ai-assisted. Look in: Dart: Row or Wrap containing IconButton, TextButton or ElevatedButton with delete or remove icons; Padding, SizedBox, Spacer | Swift/SwiftUI: HStack or ToolbarItem with Button(role: .destructive); Android/Compose: Row with IconButton delete, Modifier.size or minimumInteractiveComponentSize | Web/CSS: flex or grid groups containing a delete button, gap and margin declarations
FAIL when:
  - A destructive icon button sits directly next to a frequent safe button with no spacing or grouping
  - Destructive control is smaller than 44x44 pt or 48x48 dp without an expanded hit area
PASS/ACCEPT when:
  - Destructive control is separated from the nearest safe action by spacing, a divider or a menu
  - Destructive control meets the platform minimum target size or has an expanded hit area
  - Destructive control inside an overflow menu, action sheet or separate section
  - Swipe-action lists where the destructive swipe action is the expected pattern
Exceptions:
  - Swipe-action lists where a destructive swipe action is the platform-standard pattern
  - Destructive actions placed in an overflow or menu that already separates them
Full procedure and acceptance criteria: `qualityguard rules explain UX-DST-006`

## UX-DST-007 Bulk destructive actions state the count
low | conditional | fix risk low | autofix conditional | requires: none
Intent: Make bulk deletion consequences visible.
Checks:
  - Find multi-select flows that end in delete, remove, archive or clear
  - Check the confirmation shows the number of selected items
  - Check select-all applies to every item in the collection, not only to items already loaded or visible, or its label says which
Mode: ai-assisted. Look in: Identifiers: selectedItems, selection, isSelected, selectAll, multiSelect, SelectionMode, bulk, batch, checkbox list state | Dart: Checkbox in ListTile with selection state, bulk delete handlers; Swift: EditButton, List selection, selection-based toolbar; Compose: selectedItems state; Web: checkbox table selection, bulk action bars
FAIL when:
  - Bulk delete confirmation says Delete items or similar with no count
  - Select-all selects only the loaded page while its label or confirmation implies all items
PASS/ACCEPT when:
  - Bulk confirmation shows the exact count from the selection that will be deleted
  - Select-all label and the set it affects match
  - Selection bar that displays the count and stays visible while the destructive action is confirmed
  - Select-all implemented server-side with the total count shown before the action runs
Exceptions:
  - Single-item flows
  - Bulk actions that are fully reversible through undo
Full procedure and acceptance criteria: `qualityguard rules explain UX-DST-007`

## UX-DST-008 Sign-out and reset warn about local data loss
medium | conditional | fix risk moderate | autofix none | requires: userAuthentication, localPersistence
Intent: Warn when logging out or resetting would discard unsynced data.
Checks:
  - Check sign-out, log-out, reset and clear-local-data handlers for unsynced local records or pending write queues
  - Check whether the warning is shown only when unsynced data would be discarded
  - Check safe sign-out with nothing pending proceeds without an extra step
Mode: ai-assisted. Look in: Identifiers: signOut, logout, logOut, reset, clearData, clearAll, wipe, resetApp, pendingWrites, outbox, syncQueue, unsynced, dirty | Storage: sqflite, drift, Hive, Isar, shared_preferences, Core Data, Room, SQLite, AsyncStorage, localStorage, IndexedDB write paths | Frameworks: Firebase Auth signOut, Supabase auth signOut, Dio or fetch sync queues
FAIL when:
  - Sign-out or reset clears local database or storage with pending or dirty records and no warning
  - Warning is shown on every sign-out even when no unsynced data exists, and the user cannot proceed without extra steps
PASS/ACCEPT when:
  - Pending local data triggers a warning that states the loss before clearing
  - Sign-out with nothing pending clears data without an extra step
  - Sign-out that flushes pending writes first and clears only after the flush succeeds
  - Warning dialog that appears only when pending local records exist
Exceptions:
  - Apps where all data is server-backed and no local write queue exists
Full procedure and acceptance criteria: `qualityguard rules explain UX-DST-008`

## UX-UNS-001 Unsaved-changes prompt on leaving edited form
high | conditional | fix risk moderate | autofix none | requires: editableTextInput
Intent: Stop users from losing a long entry by accident.
Checks:
  - Find edit and compose screens with multiple fields
  - Check back, close, cancel and swipe-dismiss handlers compare the current values with the originals before leaving
  - Check a dirty form asks to save or discard, and a clean form leaves without a prompt
Mode: ai-assisted. Look in: Dart: PopScope or WillPopScope with canPop, Form with onPopInvoked, controllers compared with initial values | Swift: .interactiveDismissDisabled, dismiss confirmation on sheets, UINavigationController delegates | Kotlin/Compose: BackHandler with dirty state, OnBackPressedCallback, navigation guards in ViewModel | Web/React: beforeunload, unsaved-changes guards in router (useBlocker, Prompt), dirty state from react-hook-form isDirty
FAIL when:
  - Back or close on a dirty form leaves the screen without any prompt
  - Prompt exists on the back button but not on close or swipe
PASS/ACCEPT when:
  - Every leave path on a dirty form shows save or discard
  - A clean form leaves without a prompt
  - PopScope or equivalent guard with a confirmation dialog when dirty
  - Router blocker that prompts on navigation when the form is dirty
Exceptions:
  - Single-field quick edits where a prompt would cost more than the edit
Full procedure and acceptance criteria: `qualityguard rules explain UX-UNS-001`

## UX-UNS-002 Dirty state tracks real edits only
low | conditional | fix risk moderate | autofix none | requires: editableTextInput
Intent: Avoid prompts for untouched forms and missed prompts for changed ones.
Checks:
  - Inspect how dirty state is computed (comparison with the original snapshot or a flag set on any input event)
  - Check reverting a value back to its original clears the dirty state
  - Check a successful save clears the dirty state so no prompt appears afterwards
Mode: ai-assisted. Look in: Dart: bool dirty set in onChanged without comparison, initialValue comparisons, FormBuilder isDirty | Swift: @State hasChanges, Equatable comparison with original model | Kotlin/Compose: isDirty derived from state versus initial state | Web/React: isDirty, dirtyFields, manual dirty flags set on change events
FAIL when:
  - Dirty flag is set on the first keystroke and stays set after the user reverts the value
  - Dirty flag remains true after a successful save so the user is prompted with no changes
PASS/ACCEPT when:
  - Dirty state equals a comparison against the original snapshot
  - Save clears the flag so the next exit has no prompt
  - Dirty flag computed by comparing current and initial values
  - Form library dirty state that compares with defaultValues
Exceptions:
  - Forms that always prompt by policy, documented in the code
Full procedure and acceptance criteria: `qualityguard rules explain UX-UNS-002`

## UX-UNS-003 System gestures honor the unsaved guard
medium | recommendation | fix risk moderate | autofix none | requires: editableTextInput, mobileApp
Intent: Make the guard cover swipe-back, predictive back and sheet dismissal.
Checks:
  - List every dismissal path of the edit screen: back button, swipe-back, predictive back, modal sheet swipe-down, drag-to-dismiss
  - Check each dismissal routes through the same unsaved-changes guard
  - Check interactive dismissal is blocked or intercepted when the form is dirty
Mode: ai-assisted. Look in: Dart: PopScope canPop bound to dirty state, showModalBottomSheet isDismissible or enableDrag false, Navigator.pop calls | Swift: .interactiveDismissDisabled(isDirty), sheet presentation detents, UIAdaptivePresentationControllerDelegate with presentationControllerShouldDismiss | Kotlin/Android: OnBackPressedCallback, predictive back registration, BottomSheetDialog cancelable flag | Web: not applicable to native swipe paths; check route guards instead
FAIL when:
  - Swipe-back or predictive back leaves a dirty form without a prompt while the close button prompts
  - Sheet swipe-down dismisses a dirty form with no confirmation
PASS/ACCEPT when:
  - Every dismissal path on a dirty form is intercepted with the same save or discard prompt
  - Interactive dismissal is disabled or guarded while dirty
  - Navigator-level guard that intercepts every pop
  - Sheet that disables interactive dismissal while the form is dirty and offers a close control with confirmation
Exceptions:
  - Screens that autosave their state on every change
Full procedure and acceptance criteria: `qualityguard rules explain UX-UNS-003`

## UX-UNS-004 Draft preservation for long compose flows
low | optional | fix risk moderate | autofix none | requires: editableTextInput
Intent: Preserve drafts across interruptions for lengthy input.
Checks:
  - Check whether long compose or multi-step input persists its draft on exit, backgrounding or process death
  - Check drafts are restored with a visible indication that a draft was loaded
  - Check the user can discard a stale draft
Mode: ai-assisted. Look in: Dart: RestorationMixin, RestorableTextEditingController, drafts in sqflite, Hive or shared_preferences keyed by screen | Swift: @SceneStorage, @AppStorage, NSUserActivity state restoration, draft models in Core Data | Kotlin/Android: rememberSaveable, SavedStateHandle, DataStore draft keys, Room draft entities | Web: localStorage or IndexedDB draft keys, URL-based state for long forms
FAIL when:
  - A long compose form loses all text after the app is killed or the screen is closed without an explicit save
  - Drafts are saved but never restored on reopen
PASS/ACCEPT when:
  - Text survives backgrounding and restart and is restored with an indication
  - Restored drafts can be discarded
  - Draft saved on each change and restored with a banner saying a draft was restored
  - Server-side draft sync that is restored on open
Exceptions:
  - Short forms or sensitive fields that must not persist
  - Drafts that exist only as an explicit save-draft action the user chose
Full procedure and acceptance criteria: `qualityguard rules explain UX-UNS-004`

## UX-UNS-005 Autosave failure is visible
medium | conditional | fix risk moderate | autofix none | requires: editableTextInput
Intent: Do not claim data is saved when saving failed.
Checks:
  - Inspect autosave error handling on the write path
  - Check a visible status indicator (saving, saved, failed) is shown
  - Check pending edits are kept and retried after a failure
Mode: ai-assisted. Look in: Identifiers: autosave, autoSave, debounce save, saveDraft, onChanged calling update, Timer or debounce before a write | Status: saving, saved, syncStatus, lastSaved, SaveStatus indicators | Failure handling: catch around autosave writes, Snackbar or banner on save failure, retry queues
FAIL when:
  - Autosave failure is caught and ignored while the screen still displays Saved
  - Failed autosave drops the pending edit so the user's change is lost
PASS/ACCEPT when:
  - Failure changes the status to a failed state with a message or retry
  - Pending edits are kept until a save succeeds
  - Status label that changes to Not saved with a retry action on failure
  - Autosave that queues the pending edit and retries on the next connectivity or timer event
Exceptions:
  - Screens with explicit save only
Full procedure and acceptance criteria: `qualityguard rules explain UX-UNS-005`

## UX-INT-010 Dismissing a sheet or dialog does not discard typed input
high | conditional | fix risk moderate | autofix none | requires: editableTextInput | confirm: The app shows sheets or dialogs with text fields
Intent: Stop an accidental scrim tap or drag from discarding text the user has typed into a sheet or dialog.
Checks:
  - Find sheets and dialogs that contain text fields or other user input
  - Check whether scrim tap, drag or back dismisses them
  - Check whether dismissal with non-empty input warns, keeps a draft or is blocked
Mode: ai-assisted. Look in: Flutter: showModalBottomSheet with TextField and default isDismissible, showDialog with barrierDismissible: true in lib/**/*.dart | SwiftUI: .sheet with TextField and no interactiveDismissDisabled in **/*.swift | Compose: ModalBottomSheet or Dialog with TextField and onDismissRequest that clears state in **/*.kt | Web: modal dialog with TextField that closes on backdrop click in **/*.tsx
FAIL when:
  - A sheet or dialog with a form is dismissed by tapping the scrim or dragging down, and its typed content is discarded without warning or draft
PASS/ACCEPT when:
  - Dismissal with typed input warns or keeps the entered text
  - Discard prompt shown when the input is not empty
  - Draft kept in state and restored when the sheet reopens
Runtime check: Type text into a sheet or dialog, then tap outside it or drag it down. Confirm the user is warned or the text is kept on reopen.
Exceptions:
  - Dialogs with confirmation only and no typed input
Full procedure and acceptance criteria: `qualityguard rules explain UX-INT-010`

## UX-INT-011 Pull-to-refresh does not discard local state
medium | conditional | fix risk moderate | autofix none | requires: none | confirm: The app supports pull-to-refresh on a screen that also has editable or selectable state
Intent: Make sure a refresh gesture reloads server data without resetting what the user has typed or selected.
Checks:
  - Find pull-to-refresh handlers on screens that hold form input or selections
  - Check whether the refresh handler resets controllers, form state or selection
  - Check whether the screen warns before a reset
Mode: ai-assisted. Look in: Flutter: RefreshIndicator wrapping a Form or ListView with TextEditingController, onRefresh that clears controllers in lib/**/*.dart | SwiftUI: .refreshable that resets @State holding text or selection in **/*.swift | Compose: PullToRefreshBox with remembered text state reset in onRefresh in **/*.kt | Web: pull-to-refresh handler or overscroll reload that resets form state in **/*.tsx
FAIL when:
  - A pull-to-refresh reloads a screen that holds unsaved input or a current selection and resets them to the server state
PASS/ACCEPT when:
  - Refresh keeps unsaved input and selection, or asks before discarding them
  - Refresh that reloads list items and keeps the form state
  - Refresh that asks before discarding unsaved changes
Runtime check: Type into a field on a screen with pull-to-refresh and make a selection, then pull to refresh. Confirm the typed text and selection remain.
Exceptions:
  - Screens that hold no local state beyond the server data
Full procedure and acceptance criteria: `qualityguard rules explain UX-INT-011`

## UX-INT-016 Icon-only actions show what they do
medium | conditional | fix risk low | autofix conditional | requires: none | confirm: The app uses icon-only buttons for actions
Intent: Let sighted users tell what an icon-only button does before they tap it, especially a destructive one.
Checks:
  - Find icon-only buttons in app bars, list rows, cards and toolbars
  - Check whether each has a tooltip, long-press label or visible caption
  - Check that destructive icons (trash, remove, clear, sign out) have an explicit meaning
Mode: ai-assisted. Look in: Flutter: IconButton(icon: Icon(Icons.delete)) with no tooltip argument, or Icon inside GestureDetector in lib/**/*.dart | SwiftUI: Button { Image(systemName: "trash") } with no .help modifier or label in **/*.swift | Compose: IconButton with Icon(Icons.Default.Delete) and no tooltip wrapper in **/*.kt | Web: button containing only svg or i element with no title, aria-label or tooltip in **/*.tsx
FAIL when:
  - A trash, remove or clear icon with no tooltip, long-press label or caption triggers deletion directly, so sighted users cannot learn what it does before tapping
  - An ambiguous icon controls a destructive action with no label, such as a close icon that deletes
PASS/ACCEPT when:
  - Each icon-only action shows its name on long press or hover, and destructive icons are labelled or confirmed
  - Icon-only button with a tooltip shown on long press or hover
  - Destructive icon followed by a confirmation dialog that names the item
Runtime check: Long-press each icon-only button in the app bar, list rows and cards. Confirm each shows a label, and that a destructive icon is labelled or confirmed.
Exceptions:
  - Universally understood, non-destructive icons such as back, close or menu with a tooltip
Full procedure and acceptance criteria: `qualityguard rules explain UX-INT-016`

## CNS-DST-001 Same destructive action asks for confirmation at every entry point
high | conditional | fix risk low | autofix none | requires: none
Intent: Deleting the same record asks for confirmation from one place but removes it instantly from another, so accidental loss depends on the path taken.
Checks:
  - Find each entry point for the same irreversible operation: detail button, list swipe, context menu, bulk selection, keyboard shortcut
  - Compare confirmation presence, default focus and undo availability across entry points
  - Check the most dangerous entry point is not less protected than the others
Mode: ai-assisted. Look in: "**/*.{dart,ts,tsx,js,jsx,swift,kt,vue}" | Identifiers: onDismissed, Dismissible, swipeAction, .onDelete, delete(, remove(, destroy, clearAll, bulkDelete
FAIL when:
  - Swipe-to-delete removes the record immediately, while the detail screen's Delete asks for confirmation
  - Bulk delete has no confirmation although single delete asks for it
PASS/ACCEPT when:
  - Each entry point confirms or offers undo for the same operation with the same strength
  - Shared confirmed-action helper
  - Undo snackbar on every path for a reversible operation
Exceptions:
  - Entry points where the operation is reversible and the same undo is offered on both paths
Full procedure and acceptance criteria: `qualityguard rules explain CNS-DST-001`
