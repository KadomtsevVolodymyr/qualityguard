# ux-flow-completeness: rule instructions

Generated from the rule registry. Do not edit by hand.

## FLW-CMP-001 No non-functional buttons
high | conditional | fix risk moderate | autofix none | requires: none
Intent: Every visible control does something or is clearly disabled.
Checks:
  - Find handlers that are empty, no-op or only contain TODO, FIXME or not-implemented calls (onPressed: () {}, onTap: () {}, onClick with no body, throw UnimplementedError)
  - Find buttons and rows whose target is a placeholder (href="#", routes to an unbuilt screen, navigation to a missing route)
  - Check unavailable features are hidden or visibly disabled with a reason, not shown as active
Mode: ai-assisted. Look in: Dart: onPressed: () {}, onTap: () {}, onPressed: null on a visible active-styled button, UnimplementedError, TODO comments in widget build methods | Swift: Button {} with empty closure, TODO in action methods, fatalError placeholders | Kotlin/Compose: onClick = {} with empty body, TODO() calls in click lambdas | Web/React: onClick with empty body, href="#", href="javascript:void(0)", routes pointing to missing pages
FAIL when:
  - Visible active button calls an empty closure or only a TODO
  - Link with href="#" or a route to a screen that does not exist in release builds
PASS/ACCEPT when:
  - Each visible active control reaches an implemented action
  - Unfinished features are hidden or disabled with a reason
  - Control disabled with a visible reason and a clear unavailable state
  - Handler delegated to a parent widget or a shared action dispatcher that performs the action
Exceptions:
  - Controls in prototypes or design-only builds that are explicitly flagged and excluded from release builds
Full procedure and acceptance criteria: `qualityguard rules explain FLW-CMP-001`

## FLW-CMP-002 No placeholder or lorem content in shipped UI
medium | conditional | fix risk low | autofix none | requires: none
Intent: Keep placeholder text and test data out of production screens.
Checks:
  - Search UI strings and widget text for lorem ipsum, placeholder, TODO, test, sample, dummy and John Doe style data
  - Check debug menus, test-data seeders and developer screens are gated by a build flag or kDebugMode or #if DEBUG
  - Check placeholder images or mock data are not reachable in release builds
Mode: ai-assisted. Look in: Text literals: lorem, ipsum, placeholder, TODO, sample, dummy, test user, example.com in UI strings (lib, src, app, Views, res/values) | Gating: kDebugMode, assert, --dart-define flags, #if DEBUG, BuildConfig.DEBUG, import.meta.env.DEV, process.env.NODE_ENV checks | Debug screens: debug, dev menu, seed, mock, fake, FakeData, sampleData, mockData identifiers
FAIL when:
  - Lorem ipsum or TODO text appears in a release screen string
  - Debug or seed menu is reachable in release builds with no flag
PASS/ACCEPT when:
  - No placeholder copy is compiled into release screens
  - Debug tools are gated by a build flag or debug-only code path
  - Mock data used only in test directories or behind a debug-only provider
  - Sample content that is intended as shipped content, such as a documented onboarding example
Exceptions:
  - Documentation fixtures and sample content that is meant to be shown to users, such as a documented example
Full procedure and acceptance criteria: `qualityguard rules explain FLW-CMP-002`

## FLW-CMP-003 Primary action is clear on each screen
low | conditional | fix risk moderate | autofix none | requires: none
Intent: Make the next step obvious.
Checks:
  - Review each screen for one dominant primary action
  - Check the primary action is visually stronger than secondary actions (size, fill, position, contrast)
  - Check secondary actions do not compete with the primary action in the same visual weight
Mode: ai-assisted. Look in: Flutter: ElevatedButton or FilledButton versus TextButton or OutlinedButton on the same screen, bottomNavigationBar primary buttons | SwiftUI: .buttonStyle(.borderedProminent) versus .bordered or plain on the same view, toolbar items | Compose: Button versus OutlinedButton or TextButton in the same Column or bottom bar | Web/React: variant props on Button components (primary, secondary, ghost), CSS classes for primary actions
FAIL when:
  - Two filled or prominent buttons with equal weight compete on the same screen
  - The primary completion action is a text link while a decorative button is dominant
PASS/ACCEPT when:
  - Exactly one dominant action per screen with secondary actions in lighter variants
  - Information-only screens have no competing action
  - One filled button with secondary text or outlined actions beside it
  - Two equal choices in a dialog where neither is a recommended default
Exceptions:
  - Information-only screens with no required next step
  - Screens with two equal choices where the user must pick one and the design makes both equal by intent
Full procedure and acceptance criteria: `qualityguard rules explain FLW-CMP-003`

## FLW-CMP-004 Onboarding can be skipped or completed once
low | conditional | fix risk low | autofix conditional | requires: none
Intent: Do not force repeated or unskippable onboarding.
Checks:
  - Locate the onboarding state flag and where it is written and read
  - Test first launch: onboarding shows once, can be skipped where not required by policy, and completion persists
  - Test relaunch after completion: onboarding does not reappear
Mode: runtime. Look in: Storage keys: onboarding, hasSeenOnboarding, isFirstLaunch, onboardingCompleted in SharedPreferences, UserDefaults, DataStore, localStorage, server profile fields | Routes: onboarding, intro, welcome, tutorial route guards in the router, initialRoute decisions
FAIL when:
  - Onboarding reappears on every launch after completion
  - Onboarding has no skip control and is not a required consent step
PASS/ACCEPT when:
  - Onboarding shows once, can be skipped, and completion persists
  - Required consent steps are documented as the exception
  - Onboarding shown on first launch only with a skip control
  - Onboarding flag stored on the server and checked on login
Runtime check: Fresh install: open the app, skip onboarding, confirm the main screen appears. Then complete onboarding on a second fresh install, kill and relaunch the app, and confirm onboarding does not reappear.
Exceptions:
  - Required consent or legal acceptance steps that must be completed before use
Full procedure and acceptance criteria: `qualityguard rules explain FLW-CMP-004`

## FLW-CMP-005 Permission requests have context
medium | conditional | fix risk moderate | autofix none | requires: runtimePermissions
Intent: Ask for permissions when needed with an explanation.
Checks:
  - Find each permission request call (permission_handler, requestPermission, requestAuthorization, requestWhenInUseAuthorization, ActivityCompat.requestPermissions, Permission.request)
  - Check the request happens after a user action that needs the permission, not on app launch
  - Check a rationale or explanation is shown before the system prompt where the request is not self-explanatory
Mode: ai-assisted. Look in: Dart: permission_handler Permission.x.request(), Geolocator.requestPermission, image_picker or camera permission calls, initState permission calls | Swift: requestAuthorization, requestWhenInUseAuthorization, AVCaptureDevice.requestAccess, PHPhotoLibrary.requestAuthorization, UNUserNotificationCenter requestAuthorization | Kotlin/Android: ActivityCompat.requestPermissions, registerForActivityResult RequestPermission, rememberPermissionState, shouldShowRequestPermissionRationale | Web: navigator.permissions, getUserMedia, Notification.requestPermission
FAIL when:
  - Permissions for camera, location and notifications requested together on first launch with no context
  - Permission prompt shown on a screen with no related user action
PASS/ACCEPT when:
  - Each prompt is preceded by the action that needs the permission
  - Non-obvious permissions show a rationale before the system prompt
  - Permission requested when the user taps a camera or location feature, after a rationale
  - Launch-time permission that the app documents as required and explains on screen first
Exceptions:
  - Permissions essential at launch that the app cannot function without, explained on the launch screen
Full procedure and acceptance criteria: `qualityguard rules explain FLW-CMP-005`

## FLW-CMP-006 Permission denial recovery path
medium | conditional | fix risk low | autofix none | requires: runtimePermissions
Intent: Offer a route to settings after permanent denial.
Checks:
  - Trace the denied and permanently denied branches of each permission request
  - Check a recovery path exists: a message with a link or button to app settings, or an alternative flow that works without the permission
  - Check the denied branch does not leave a blank or dead-end screen
Mode: ai-assisted. Look in: Dart: PermissionStatus.denied, permanentlyDenied, openAppSettings(), Geolocator openAppSettings or openLocationSettings | Swift: .denied and .restricted authorization status, UIApplication.openSettingsURLString | Kotlin/Android: shouldShowRequestPermissionRationale false after denial, Intent with Settings.ACTION_APPLICATION_DETAILS_SETTINGS | Web: Permission state denied, instructions to reset site permissions
FAIL when:
  - Denied branch shows an empty screen or a spinner with no message
  - Permanently denied branch repeats the system prompt, which the OS will not show
PASS/ACCEPT when:
  - Denied and permanently denied branches each show a message and a route forward
  - Settings link opens the app's settings page
  - Permanently denied state that shows Open settings with the reason
  - Feature that falls back to manual entry when location is denied
Exceptions:
  - Optional features that are hidden on denial, provided the rest of the app remains reachable
Full procedure and acceptance criteria: `qualityguard rules explain FLW-CMP-006`

## FLW-CMP-007 Completion leads somewhere
low | conditional | fix risk low | autofix conditional | requires: none
Intent: End flows with a clear next destination.
Checks:
  - Follow each multi-step flow to its final step (checkout, booking, upload, onboarding, submit)
  - Check what the final step shows and where the user is taken next
  - Check the success screen offers a logical next action or a return path
Mode: ai-assisted. Look in: Route calls at the end of flows: pushReplacement, pushAndRemoveUntil, popUntil, Navigator.pop, router.go, navigate(), popToRoot | Success screens: Success, Done, Confirmation, Thanks, completion widgets | Swift: dismiss, popToRootViewController, NavigationPath reset; Compose: navController.navigate with popUpTo
FAIL when:
  - Success screen has no action and no navigation, leaving the user stuck
  - Flow completes and pops to a screen that no longer exists or is blank
PASS/ACCEPT when:
  - Completion navigates to a sensible destination or shows an action that does
  - Success screens have at least one working exit
  - Completion that returns to the list or detail screen of the saved item
  - Success screen with Done and View actions
Exceptions:
  - Terminal flows that intentionally end the session or app use, with a clear final message
Full procedure and acceptance criteria: `qualityguard rules explain FLW-CMP-007`

## FLW-CMP-008 Sign-in flow supports recovery
medium | conditional | fix risk moderate | autofix none | requires: userAuthentication
Intent: Let users recover from forgotten credentials.
Checks:
  - Inspect sign-in screens for a forgotten-password or account recovery entry point
  - Check the reset path is reachable from the sign-in screen and completes (reset screen, email link handling, or identity provider UI)
  - Check sign-in error messages do not reveal whether an account exists where the product policy forbids it
Mode: ai-assisted. Look in: Text and identifiers: forgot password, reset password, recover account, sendPasswordResetEmail, resetPassword, forgotPassword routes | Auth: FirebaseAuth sendPasswordResetEmail, supabase.auth.resetPasswordForEmail, Cognito forgotPassword, Auth0 reset flow | Error mapping: user-not-found, invalid-credential, wrong password messages in sign-in error handling
FAIL when:
  - Sign-in screen has no route to reset or recover credentials
  - Reset route exists but completes with no visible result or no working request
PASS/ACCEPT when:
  - Recovery entry point is reachable and reaches a working reset
  - Errors for unknown accounts match errors for wrong passwords where policy requires
  - Forgot password link that opens the reset flow
  - Generic sign-in error that does not reveal account existence
Exceptions:
  - Passwordless or SSO-only apps where credential recovery does not apply, with no password field
Full procedure and acceptance criteria: `qualityguard rules explain FLW-CMP-008`

## FLW-CMP-009 Feature flags do not leave empty UI
low | conditional | fix risk moderate | autofix none | requires: none
Intent: Remove entry points when a feature is off.
Checks:
  - Find flag-controlled screens, tabs, buttons and menu entries (feature flags from Remote Config, LaunchDarkly, Unleash, Statsig, or local booleans)
  - Check entry points are removed or hidden when the flag is off
  - Check no empty container, section header or empty list remains when the feature is disabled
Mode: ai-assisted. Look in: SDKs: FirebaseRemoteConfig getBool, LaunchDarkly variation, Unleash isEnabled, Statsig checkGate, feature_flags or featureFlags helpers | Conditions: if (flag) around widgets, isFeatureEnabled, showFeature, ternaries rendering empty Column or SizedBox | Navigation: tabs or menu entries built from a list filtered by flags
FAIL when:
  - Tab or menu entry is visible when the flag is off and opens an empty screen
  - Section header remains with no items when the flag hides its content
PASS/ACCEPT when:
  - Flag-off state removes the entry point and its container
  - Deep link to a disabled feature redirects rather than rendering an empty screen
  - Entry point filtered out of the list before rendering
  - Flag applied at route level that redirects when off
Exceptions:
  - Flags with a documented placeholder state that is intentionally shown to users
Full procedure and acceptance criteria: `qualityguard rules explain FLW-CMP-009`

## FLW-CMP-010 Rating and review prompts are not intrusive
informational | recommendation | fix risk low | autofix conditional | requires: mobileApp
Intent: Time rating requests after positive moments.
Checks:
  - Find rating and review prompt triggers (in_app_review, InAppReview, SKStoreReviewController, requestReview, ReviewManager)
  - Check the trigger follows a positive moment rather than launch or an error
  - Check the prompt is rate-limited in the app and not shown during a critical task
Mode: ai-assisted. Look in: Dart: in_app_review requestReview, InAppReview.instance.requestReview, rate prompt counters in shared_preferences | Swift: SKStoreReviewController.requestReview, SKStoreReviewController calls in success handlers | Kotlin/Android: ReviewManagerFactory, requestReviewFlow, launchReviewFlow, Play In-App Review calls
FAIL when:
  - Review prompt is requested in app launch or in the first screen
  - Review prompt is requested inside an error or payment failure handler
PASS/ACCEPT when:
  - Review request follows a positive milestone and is limited by a counter or timestamp
  - No review request happens on launch or in an error branch
  - Review request after a user completes several successful tasks, with a stored counter
  - Explicit Rate the app button in settings that triggers the review request
Exceptions:
  - Apps without any rating prompt
Full procedure and acceptance criteria: `qualityguard rules explain FLW-CMP-010`

## UX-INT-006 Disabled actions outside forms explain why
low | conditional | fix risk low | autofix none | requires: none | confirm: The app disables actions outside forms based on app state
Intent: Tell the user why a purchase, share, continue or send action is unavailable.
Checks:
  - Find buttons and actions disabled outside forms (purchase, share, continue, send, export)
  - Check whether a visible text, helper or tooltip gives the reason
  - Check whether tapping the disabled control or viewing the screen explains what is missing
Mode: ai-assisted. Look in: Flutter: onPressed: null on ElevatedButton, FilledButton, IconButton in lib/**/*.dart, Tooltip usage around disabled controls | SwiftUI: .disabled(...) on Button or toolbar items in **/*.swift | Compose: enabled = false on Button or IconButton in **/*.kt | React: disabled={...} on button elements in **/*.tsx without a helper text
FAIL when:
  - A purchase, share, continue or send control is disabled with no text, helper or tooltip saying what is missing
  - The disabled state changes with the data but the reason appears only after an interaction that does nothing
PASS/ACCEPT when:
  - Each disabled action explains its requirement on the screen
  - Helper text beneath the disabled button naming the requirement
  - Enabled control that explains the blocker when tapped
Runtime check: Open each screen with a disabled primary or secondary action and read the screen. Confirm the reason is visible or appears when the user taps the control.
Exceptions:
  - Form submit controls, covered by FRM-STR-008
  - Offline-disabled controls, covered by UX-OFF-005
Full procedure and acceptance criteria: `qualityguard rules explain UX-INT-006`

## UX-INT-012 Codes, IDs and addresses can be copied
low | recommendation | fix risk low | autofix none | requires: none | confirm: The app shows booking codes, order numbers, addresses or reference IDs that users need to reuse
Intent: Let users copy booking codes, order numbers, addresses and references instead of retyping them.
Checks:
  - Find booking codes, order numbers, voucher codes, addresses and reference IDs shown on screen
  - Check for a copy action or selectable text
  - Check whether the text selection is disabled on these values
Mode: ai-assisted. Look in: Flutter: Text(orderId) without SelectableText or enableInteractiveSelection in lib/**/*.dart; Clipboard.setData usage | SwiftUI: Text(code) without .textSelection(.enabled); UIPasteboard or ClipboardManager usage in **/*.swift | Compose: Text(code) without SelectionContainer; ClipboardManager usage in **/*.kt | Web: user-select: none on code or id elements; navigator.clipboard usage in **/*.tsx, **/*.css
FAIL when:
  - A booking code, order number, voucher or wallet address is shown as plain text with no copy action and no selectable text, so the user must retype it
  - Selection is disabled on a code or address the user needs to reuse
PASS/ACCEPT when:
  - Reusable codes, IDs and addresses can be copied with one action or by selecting them
  - Copy button next to the value with a confirmation
  - Selectable text for the value
Runtime check: Open an order or booking detail screen. Confirm the code or address can be copied by a button or by selecting the text.
Exceptions:
  - Secrets, passwords, one-time passwords and session tokens, which should not be exposed for copying
Full procedure and acceptance criteria: `qualityguard rules explain UX-INT-012`

## CNS-TRM-001 Same action or status name means the same outcome on every screen
medium | conditional | fix risk low | autofix none | requires: none
Intent: One word used for different outcomes, such as Remove meaning delete on one screen and hide on another, makes users trigger the wrong action.
Checks:
  - List action labels and status labels across screens: buttons, menu items, swipe actions, badges, tab titles and dialog titles
  - Group labels by the operation or state they trigger
  - Flag a label that triggers different effects in different places, or a status word that means different things
Mode: ai-assisted. Look in: "**/*.{dart,ts,tsx,js,jsx,swift,kt,vue,arb,json,strings,xml}" | Localization resource files and literal strings in button, menu and badge widgets
FAIL when:
  - Remove deletes the item permanently on the detail screen but only hides it on the list screen
  - Status Pending means awaiting payment on one screen and awaiting review on another
PASS/ACCEPT when:
  - Each label maps to exactly one effect and each effect carries one label across screens
  - Synonyms with identical effects
  - Status word reused only within one state machine's documented meaning
Exceptions:
  - Synonyms that trigger exactly the same effect, such as Sign in and Log in, when the product uses them consistently
Full procedure and acceptance criteria: `qualityguard rules explain CNS-TRM-001`

## CNS-BTN-001 Same kind of dialog places its primary and cancel actions consistently
low | recommendation | fix risk low | autofix none | requires: none
Intent: Confirm and cancel buttons that swap position or wording between similar dialogs make users tap the wrong one.
Checks:
  - Group dialogs, bottom sheets and confirmation prompts by the decision they ask for
  - Compare position, order, color role and label of the primary and cancel actions within each group
  - Flag a group where the same decision places the affirmative action on different sides or uses different cancel wording
Mode: ai-assisted. Look in: "**/*.{dart,ts,tsx,js,jsx,swift,kt,vue}" | Identifiers: AlertDialog, showDialog, CupertinoAlertDialog, UIAlertController, AlertDialog.Builder, Modal, BottomSheet, confirm(, ConfirmDialog
FAIL when:
  - Save-changes prompt puts Discard on the right in one flow and on the left in another, with the affirmative action switching sides
  - One prompt uses Cancel and another uses Not now for the same decision to stay in the editor
PASS/ACCEPT when:
  - Similar dialogs keep the same action order, position and cancel wording across the app
  - Shared confirm dialog component
  - Platform-native button order in each platform build
Exceptions:
  - Platform-mandated ordering that differs between iOS and Android when each platform's convention is followed
Full procedure and acceptance criteria: `qualityguard rules explain CNS-BTN-001`
