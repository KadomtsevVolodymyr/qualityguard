# ui-layout-robustness: rule instructions

Generated from the rule registry. Do not edit by hand.

## UI-LAY-001 Content respects safe areas and insets
high | conditional | fix risk moderate | autofix none | requires: mobileApp
Intent: Prevent content under notches, bars and gesture areas.
Checks:
  - Check use of safe area and window insets
  - Test notched devices
Mode: ai-assisted. Look in: Flutter: SafeArea, MediaQuery.padding, Scaffold(extendBody/extendBodyBehindAppBar) in lib/**/*.dart | SwiftUI: ignoresSafeArea, safeAreaInset in **/*.swift | UIKit: safeAreaLayoutGuide, additionalSafeAreaInsets in **/*.swift | Compose: WindowInsets, systemBarsPadding, enableEdgeToEdge in **/*.kt | Android Views: fitsSystemWindows, setOnApplyWindowInsetsListener in **/*.java and **/*.kt
FAIL when:
  - An interactive control or text is positioned under the status bar, notch or home indicator, with no inset padding on it or any ancestor
  - A bottom action button sits in the gesture area with no bottom inset applied
  - Edge-to-edge is enabled globally but no screen adds insets to its content
PASS/ACCEPT when:
  - All interactive content is inside SafeArea, WindowInsets or an equivalent container
  - Only backgrounds or media extend under system bars
  - Background or decorative layers that extend edge to edge while interactive content is padded inside SafeArea or WindowInsets
  - A Scaffold, Material AppBar or NavigationStack that already applies system bar padding to its body
  - Immersive media screens listed as an exception in the rule
Runtime check: On a device with a notch or cutout and on an Android device with gesture navigation, open each screen that extends edge to edge and confirm no control or text is hidden under the status bar, cutout or home indicator. Note device model and OS version for each finding.
Exceptions:
  - Immersive media
Full procedure and acceptance criteria: `qualityguard rules explain UI-LAY-001`

## UI-LAY-002 Text does not overflow or clip
medium | conditional | fix risk moderate | autofix none | requires: none
Intent: Make sure long strings, localization and scaling never hide meaningful content, and that any truncation keeps the full value reachable.
Checks:
  - Test long strings and large font
  - Check ellipsis, wrap and flex
Mode: runtime. Look in: Flutter: Text( with maxLines, overflow:, TextOverflow in lib/**/*.dart | SwiftUI: Text lineLimit, truncationMode, fixedSize in **/*.swift | Compose: Text maxLines, overflow, softWrap in **/*.kt | Web: text-overflow, white-space, line-clamp, overflow:hidden in **/*.css, **/*.tsx, **/*.vue | Layout containers: Row, HStack, flex rows and fixed-width containers holding text
FAIL when:
  - Text in a fixed-width or unbounded row is clipped, overlaps neighbouring widgets, or triggers an overflow error in debug builds
  - Fixed-height containers cut text with no ellipsis or scroll
  - Truncated or clipped text hides meaningful information (a price digit, a condition, an error reason, a button verb) and the full text is not reachable through a tooltip, expand control, detail screen, copy action or semantics label
PASS/ACCEPT when:
  - Long text wraps at every tested width, or truncates only where the full value stays reachable
  - No overflow indicator is shown with the longest test strings and no meaningful information is cut
  - Text with an explicit maxLines and ellipsis or wrap policy
  - Single-glyph labels such as icons or counters with a bounded value
  - A shared text widget that applies overflow handling and is used at the call site
  - Ellipsis with a tooltip, expand control, detail screen or semantics label that exposes the full value
  - Ellipsis on a repeated or decorative label where the same information is shown in full elsewhere on the screen
Runtime check: Set the largest system text size, switch to a long-string locale such as German, and enter a 60 to 100 character title in each text-heavy screen. Confirm there is no clipped text, no overlap and no overflow indicator. Record the screen, the string and the device.
Exceptions:
  - Single-glyph labels
Full procedure and acceptance criteria: `qualityguard rules explain UI-LAY-002`

## UI-LAY-003 Dynamic type and font scaling supported
high | conditional | fix risk moderate | autofix none | requires: none
Intent: Respect user text size settings.
Checks:
  - Search for fixed text sizes (fontSize in px or pt, sp-less values, hard-coded TextStyle sizes) and scale clamping (textScaler, textScaleFactor, maxScaleFactor, sizeCategory caps)
  - Test at the largest system text size on iOS and Android, and at 200 percent browser text zoom on web
Mode: runtime. Look in: Flutter: TextStyle fontSize, textScaler, textScaleFactor, MediaQuery.textScalerOf in lib/**/*.dart | SwiftUI: .font(.system(size:)), dynamicTypeSize, sizeCategory in **/*.swift | Compose: TextUnit in sp vs dp, fontScale in **/*.kt | Web: px font-size values, rem or em usage, zoom in **/*.css | Tokens: typography definitions in theme or design-token files
FAIL when:
  - Body or label text uses a fixed px, pt or dp size with no scaling, and the screen breaks at the largest size
  - A global or per-screen text scale is capped below the system setting with no justification
PASS/ACCEPT when:
  - Text uses scalable units or system text styles throughout the flagged screens
  - Layout stays usable at the largest size
  - Text sizes given in sp (Android), in text styles that follow Dynamic Type (iOS), or in rem or em (web)
  - A documented scale cap on a specific decorative label with a written justification
  - Icon and glyph sizing, which the rule excludes
Runtime check: Set the largest system text size (iOS Accessibility Larger Text or Android font size maximum) and open each main screen. Confirm text is not clipped, controls remain reachable and the layout remains usable. On web, set browser text zoom to 200 percent and repeat.
Exceptions:
  - Non-text glyph sizing
Full procedure and acceptance criteria: `qualityguard rules explain UI-LAY-003`

## UI-LAY-004 Scrollable when content may exceed viewport
medium | conditional | fix risk low | autofix none | requires: none
Intent: Avoid clipped content on small screens and large text.
Checks:
  - Check screens with fixed-height columns
  - Test small device
Mode: runtime. Look in: Flutter: Column with fixed-height SizedBox or Container, ListView vs SingleChildScrollView in lib/**/*.dart | SwiftUI: VStack without ScrollView, .frame(height:) on content in **/*.swift | Compose: Column without verticalScroll or LazyColumn in **/*.kt | Web: height: 100vh, fixed height containers, overflow:hidden in **/*.css, **/*.tsx
FAIL when:
  - A fixed-height column holds content that is cut off or unreachable on a small screen or at large text size
  - A bottom action is pushed outside the viewport with no way to scroll to it
PASS/ACCEPT when:
  - Long or variable content scrolls within the screen
  - All controls, including bottom buttons, are reachable at the smallest supported size
  - Content inside ScrollView, SingleChildScrollView, verticalScroll, LazyColumn, ListView or overflow:auto
  - Screens whose content is provably bounded and fits the smallest supported viewport
  - A keyboard-aware scroll wrapper that is applied at the screen root
Runtime check: Open each screen on the smallest supported device size and at the largest system text size. Scroll to the bottom and confirm every control remains reachable and no content is clipped.
Exceptions:
  - Screens known to fit
Full procedure and acceptance criteria: `qualityguard rules explain UI-LAY-004`

## UI-LAY-005 Keyboard does not cover focused input
medium | conditional | fix risk moderate | autofix none | requires: editableTextInput
Intent: Keep the focused field and action visible.
Checks:
  - Test input near bottom
  - Check inset handling
Mode: runtime. Look in: Flutter: Scaffold resizeToAvoidBottomInset, MediaQuery.viewInsets, TextField in lib/**/*.dart | SwiftUI: keyboard safe area, ScrollViewReader, .ignoresSafeArea(.keyboard) in **/*.swift | Compose: imePadding, WindowInsets.ime, adjustResize in **/*.kt and AndroidManifest.xml | Web: 100vh on forms, position:fixed submit buttons in **/*.css, **/*.tsx
FAIL when:
  - Focused input or submit button is hidden behind the keyboard and cannot be scrolled into view
  - Bottom action stays under the keyboard with no inset or scroll handling
PASS/ACCEPT when:
  - The focused field and the submit action stay visible while the keyboard is open
  - Screen resizes or scrolls when the keyboard appears
  - Scaffold or screen root with resizeToAvoidBottomInset or equivalent keyboard handling
  - Inputs placed at the top of the screen where the keyboard cannot cover them
  - A keyboard-aware scroll view that scrolls the focused field into view
Runtime check: On a phone, focus each text field placed in the bottom half of the screen and in each bottom sheet. Confirm the field and the submit or continue action remain visible above the keyboard. Repeat on web at a small viewport height where a virtual keyboard is open.
Exceptions:
  - Fields at top
Full procedure and acceptance criteria: `qualityguard rules explain UI-LAY-005`

## UI-LAY-006 Orientation changes do not break layout
medium | conditional | fix risk moderate | autofix none | requires: mobileApp
Intent: Support landscape where allowed.
Checks:
  - Rotate each screen
  - Check layout
Mode: runtime. Look in: iOS: UISupportedInterfaceOrientations in Info.plist, supportedInterfaceOrientations in **/*.swift, AppDelegate orientation masks | Android: android:screenOrientation and android:configChanges in AndroidManifest.xml, setRequestedOrientation in **/*.kt | Flutter: SystemChrome.setPreferredOrientations in lib/**/*.dart | Layout code: fixed-size frames and fixed-width containers in layout files
FAIL when:
  - A supported orientation shows clipped, overlapping or unreachable content on a main screen
  - The app crashes or resets state on rotation because of layout assumptions
PASS/ACCEPT when:
  - Every supported orientation shows complete, reachable content
  - Unsupported orientations are locked by an intentional, documented setting
  - Portrait-only app or screen with a documented, intentional lock
  - Screens that intentionally lock orientation for camera or media capture
  - Layouts that adapt through constraints, flex or safe-area aware containers
Runtime check: On a phone and, if supported, a tablet, rotate the device on each main screen and on each form. Confirm no content is clipped and no control is unreachable, and check that the screen keeps user input after rotation.
Exceptions:
  - Portrait-only apps
Full procedure and acceptance criteria: `qualityguard rules explain UI-LAY-006`

## UI-LAY-007 Responsive layout across window sizes
medium | conditional | fix risk moderate | autofix none | requires: none
Intent: Adapt to tablets, foldables and wide browsers.
Checks:
  - Test wide and narrow
  - Check max width
Mode: runtime. Look in: Web: @media queries, max-width containers, grid and flex layouts in **/*.css, **/*.scss, **/*.tsx | Flutter: LayoutBuilder, MediaQuery.sizeOf, breakpoints in lib/**/*.dart | SwiftUI: horizontalSizeClass, GeometryReader, adaptive layouts in **/*.swift | Compose: WindowSizeClass, BoxWithConstraints in **/*.kt
FAIL when:
  - Form fields, buttons or text blocks stretch edge to edge on a wide viewport with no width limit
  - Content is unusable or clipped at a narrow width or on a foldable's inner display
PASS/ACCEPT when:
  - Content uses a width limit or adaptive layout at wide and narrow sizes
  - Controls keep a sensible size at both extremes
  - Layout with a max-width container or content column on wide screens
  - Adaptive navigation (rail or drawer) that switches with width class
  - Phone-only apps that are excluded by the applicability flag
Runtime check: Resize a desktop browser window from 320 px to over 1400 px wide, or open a tablet or foldable in both postures, and check each main page. Confirm no control or text block stretches past a readable width and nothing is clipped at the narrowest width.
Exceptions:
  - Phone-only apps
Full procedure and acceptance criteria: `qualityguard rules explain UI-LAY-007`

## UI-LAY-008 Touch targets meet minimum size
medium | conditional | fix risk low | autofix none | requires: none
Intent: Keep controls comfortably tappable so mis-taps do not trigger a neighbouring action.
Checks:
  - Inspect control sizes
  - Check padding and hit areas
Mode: ai-assisted. Look in: Flutter: IconButton, InkWell, GestureDetector, SizedBox, minimumSize, padding in lib/**/*.dart | SwiftUI: Button, .frame(width:height:), contentShape in **/*.swift | Compose: IconButton, Modifier.size, minimumInteractiveComponentSize in **/*.kt | Web: button, a, input CSS height, padding and width in **/*.css and component styles
FAIL when:
  - An icon-only or small control has a declared hit area clearly below about 44 pt or 48 dp, with no hit-area extension
  - Two adjacent small targets have no spacing and are easy to mis-tap
  - A small target sits next to a destructive or irreversible control, so a mis-tap deletes, pays or sends instead of the intended action
PASS/ACCEPT when:
  - Controls meet the size or have an extended hit area
  - Adjacent targets are separated
  - Targets at least about 44 pt or 48 dp, or extended to that by hit slop, contentShape or minimumInteractiveComponentSize
  - Dense desktop tables listed as an exception
  - Inline text links inside running text
Exceptions:
  - Dense desktop tables
Full procedure and acceptance criteria: `qualityguard rules explain UI-LAY-008`

## UI-LAY-009 Long content in lists is handled
low | conditional | fix risk low | autofix conditional | requires: none
Intent: Handle very long titles and counts.
Checks:
  - Test with long data
  - Check line limits
Mode: runtime. Look in: Flutter: ListView.builder, ListTile title and subtitle, Text maxLines in lib/**/*.dart | SwiftUI: List, Text lineLimit in **/*.swift | Compose: LazyColumn items, Text maxLines in **/*.kt | Web: list and card components, line-clamp in **/*.tsx, **/*.css
FAIL when:
  - A long title pushes trailing actions off-row or overlaps the next row
  - Row height grows unbounded and breaks the list layout
  - A truncated title hides the part that tells similar items apart and no detail view, tooltip or long-press shows the full title
PASS/ACCEPT when:
  - Long titles truncate or wrap within the row, actions stay visible and the full title is reachable from the item
  - Row text with maxLines and ellipsis and a flexible width
  - Fixed-format data (codes, IDs) listed as an exception
  - Backend or form validation that caps the length, verified in code
Runtime check: Load a list with a 200-character title and a five-digit count. Confirm rows keep their structure, actions stay visible and rows do not overlap.
Exceptions:
  - Fixed-format data
Full procedure and acceptance criteria: `qualityguard rules explain UI-LAY-009`

## UI-LAY-010 Sticky and overlay bars do not hide content
low | conditional | fix risk low | autofix conditional | requires: none
Intent: Add padding so the last item is reachable.
Checks:
  - Scroll to end
  - Check bottom padding
Mode: runtime. Look in: Flutter: Scaffold bottomNavigationBar, bottomSheet, ListView padding in lib/**/*.dart | SwiftUI: .toolbar, safeAreaInset(edge: .bottom), TabView in **/*.swift | Compose: Scaffold bottomBar, contentPadding in **/*.kt | Web: position:fixed or sticky bars, padding-bottom on scroll containers in **/*.css, **/*.tsx
FAIL when:
  - The last list item or form field can be scrolled only partly, or not at all, because a fixed bar covers it
  - A floating action button hides the final content row with no padding
PASS/ACCEPT when:
  - Scrolling reaches the last item and it is visible above the bar
  - Scaffold or safeAreaInset that reserves space for the bar
  - Translucent overlays that are intentionally drawn over content (listed as an exception)
  - Scroll content that ends above the bar through explicit padding
Runtime check: Open each screen with a fixed bottom bar or floating button, scroll to the end, and confirm the last item and its controls are fully visible and tappable above the bar.
Exceptions:
  - Overlays intentionally translucent
Full procedure and acceptance criteria: `qualityguard rules explain UI-LAY-010`

## UX-TXT-004 Button labels keep their full meaning
medium | conditional | fix risk low | autofix none | requires: none | confirm: Buttons in the app use text labels
Intent: Stop button labels from losing words so the action is still understood at every text size and in every language.
Checks:
  - Find buttons with a fixed width, a single-line limit or a bottom-bar slot
  - Check whether the label can exceed that width at the largest text size or in a long translation
  - Check whether a clipped label has its full text in a tooltip, confirmation or semantics label
Mode: ai-assisted. Look in: Flutter: ElevatedButton, FilledButton, TextButton with SizedBox(width:) or Text maxLines: 1 and overflow: TextOverflow.ellipsis in lib/**/*.dart; FittedBox around button Text | SwiftUI: Button label with lineLimit(1), frame(width:) or minimumScaleFactor in **/*.swift | Compose: Button with Text maxLines = 1, Modifier.width or Modifier.widthIn in **/*.kt | Web: button with fixed width, white-space: nowrap or text-overflow: ellipsis in **/*.css, **/*.tsx
FAIL when:
  - A button label is cut to an unfinished word or a single letter (for example Confirm pu...) and its full text appears nowhere on the screen
  - A fixed-width button wraps or clips its label at the largest text size so the verb or object is hidden
PASS/ACCEPT when:
  - Every label reads in full at the largest text size and in the longest tested translation
  - Button label that wraps to two lines within a flexible width
  - Clipped label whose full text is announced and shown in a confirmation or tooltip
Runtime check: Set the largest text size and a long-string locale. Open each screen with a fixed-width or bottom-bar button. Confirm each label reads in full or wraps.
Exceptions:
  - Icon plus short label where the clipped word repeats the visible icon meaning and the full label is in the semantics label
Full procedure and acceptance criteria: `qualityguard rules explain UX-TXT-004`

## UX-TXT-006 Truncated descriptions and message bodies have a full-content path
medium | conditional | fix risk low | autofix none | requires: none | confirm: The app shows long user or content descriptions in lists or cards
Intent: A list or card may preview long text, but the user must still be able to read the full description, note or message.
Checks:
  - Find list rows and cards that show descriptions, comments, notes or message bodies with a line limit
  - Check whether the row or card opens a detail view that shows the full text
  - Check for an expand control, tooltip or semantics path when the row does not navigate
Mode: ai-assisted. Look in: Flutter: Text with maxLines and TextOverflow.ellipsis in ListTile subtitle, Card content or item builders in lib/**/*.dart | SwiftUI: Text with lineLimit inside List or LazyVStack rows in **/*.swift | Compose: Text with maxLines inside LazyColumn item composables in **/*.kt | Web: -webkit-line-clamp, line-clamp, text-overflow: ellipsis on p, td or div in **/*.css, **/*.tsx; missing title attribute
FAIL when:
  - An item description, comment or message body is truncated in a list or card, and no detail screen, expand control, tooltip or semantics path shows the full text
  - A web line-clamp hides text and no title attribute, expand control or detail link exists
PASS/ACCEPT when:
  - Every truncated preview leads to the full text in one step
  - Preview with maxLines plus a more control or detail navigation on the same row
  - List preview where the detail screen that the row opens shows the full text
Runtime check: Create an item with a 1000-character description. Confirm the list preview is truncated and that tapping the row or its more control shows the full text.
Exceptions:
  - Search result snippets where the full item is one tap away
Full procedure and acceptance criteria: `qualityguard rules explain UX-TXT-006`

## UX-TXT-009 Long unbroken strings stay readable and actionable
medium | conditional | fix risk low | autofix none | requires: none | confirm: The app shows or accepts URLs, email addresses, postal addresses or long identifiers
Intent: Make sure long URLs, emails, addresses and identifiers are shown in full or can be verified, not cut or pushed off-screen.
Checks:
  - Find widgets that render URLs, emails, addresses or identifiers inside rows or confirmation screens
  - Check for break opportunities and an overflow policy (wrap, scroll, or full value shown elsewhere)
  - Check whether the trailing actions stay visible when the string is long
Mode: ai-assisted. Look in: Flutter: Text or SelectableText of URLs, emails or ids inside Row without Flexible or Expanded in lib/**/*.dart | SwiftUI: Text(url) or Text(email) without fixedSize or lineLimit adjustments in **/*.swift | Compose: Text of email or url inside Row without weight in **/*.kt | Web/CSS: word-break, overflow-wrap, white-space: nowrap or text-overflow on links, code or email elements in **/*.css, **/*.tsx
FAIL when:
  - A long URL, email, address or identifier runs past its container, cutting its end or pushing trailing actions off-screen
  - A long email or URL is ellipsized on a confirmation screen so the user cannot verify the recipient or the link
PASS/ACCEPT when:
  - Long values are fully visible or copyable and trailing actions stay reachable
  - String that wraps with a break policy and keeps its full value visible
  - Truncated value in a list row with the full value on the detail screen or a copy action
Runtime check: Enter an 80-character email and a 200-character URL on a confirmation or detail screen at the smallest width. Confirm the full value is visible or copyable and the trailing buttons are reachable.
Exceptions:
  - Identifiers shown in a list with a full value on the detail screen
Full procedure and acceptance criteria: `qualityguard rules explain UX-TXT-009`

## UX-TXT-010 Fixed text heights do not clip content
medium | conditional | fix risk moderate | autofix none | requires: none | confirm: The app uses cards, tiles or banners with text in a fixed-size container
Intent: Let text containers grow with their content so default-size and translated text is not cut off.
Checks:
  - Find text containers with a hardcoded height, max-height or fixed frame
  - Compare the height with the typical wrapped height at default text size and in the longest translation
  - Check whether the overflow is hidden with no scroll or expansion
Mode: ai-assisted. Look in: Flutter: SizedBox(height:), Container(height:) or ConstrainedBox around Text in cards, tiles and banners in lib/**/*.dart | SwiftUI: frame(height:) on containers with Text in **/*.swift | Compose: Modifier.height on Surface, Card or Box that contains Text in **/*.kt | Web: height: px on p, div or li with overflow: hidden in **/*.css, **/*.tsx
FAIL when:
  - A text container uses a fixed height smaller than its typical wrapped content at default text size, and the overflow is hidden with no scroll
  - A translated string that needs one more line than the fixed height cuts the last line or the action beneath it
PASS/ACCEPT when:
  - Text containers grow with their content or scroll, and no line is cut at default size or in translation
  - Fixed height on a decorative container that contains no text
  - Fixed height measured to fit the longest supported translation, with a test covering it
Runtime check: Switch to the longest supported locale at default text size and open each card, tile and banner with multi-line text. Confirm no line is cut and nothing overlaps.
Exceptions:
  - Fixed heights on containers that hold a single icon or no text, and on scrollable areas
Full procedure and acceptance criteria: `qualityguard rules explain UX-TXT-010`

## UX-TXT-011 Truncation keeps the part that tells similar items apart
low | recommendation | fix risk low | autofix none | requires: none | confirm: The app lists files, accounts, orders or versioned items with long names
Intent: When text must be cut, keep the part that distinguishes one item from another.
Checks:
  - Find lists of file names, account numbers, order IDs or versioned titles that are truncated
  - Check whether the truncated part is the only distinguishing text (version, number, year, last digits)
  - Check for a middle ellipsis, a full value on hover or a detail screen
Mode: ai-assisted. Look in: Flutter: Text with TextOverflow.ellipsis for file names, account or order ids in lib/**/*.dart | SwiftUI: Text with truncationMode(.middle) or .tail on file or account rows in **/*.swift | Compose: Text with TextOverflow.Ellipsis on file or account names in **/*.kt | Web: text-overflow: ellipsis on file or id cells in **/*.css, **/*.tsx
FAIL when:
  - File names, account numbers or item ids end-truncated so every row shows the same prefix and the rows cannot be told apart
  - A title truncated at the end hides the version, number or year that distinguishes items
PASS/ACCEPT when:
  - Similar items remain distinguishable in the list at the default width
  - Middle ellipsis that keeps the version or the last digits visible
  - Tail-truncated title where the identifying part is at the start
Runtime check: Create files named report_2025_v1 to report_2025_v9 with long common prefixes and view the list at the default width. Confirm each row shows its distinguishing part.
Exceptions:
  - Lists where the full identifier is shown on the row at default size
Full procedure and acceptance criteria: `qualityguard rules explain UX-TXT-011`

## UI-TXT-002 Price and action rows do not collide on narrow screens
medium | conditional | fix risk moderate | autofix none | requires: none | confirm: The app shows prices or labels beside action buttons in list rows, cards or carts
Intent: Keep a price or label and its action button from overlapping on the smallest supported widths.
Checks:
  - Find rows that place a price, label or status next to a button or icon action
  - Check whether the row uses flexible or wrapping slots for the text and fixed slots for the action
  - Check the behaviour at about 320 px or 360 dp width with the largest text size
Mode: ai-assisted. Look in: Flutter: Row with Text and ElevatedButton or IconButton without Expanded, Flexible or Wrap in lib/**/*.dart | SwiftUI: HStack with Text and Button without layoutPriority in **/*.swift | Compose: Row with Text and Button without Modifier.weight in **/*.kt | Web: flex row with fixed widths on text and button in **/*.css, **/*.tsx
FAIL when:
  - On a 320 px or 360 dp width, a price or label and an action button in one Row overlap, wrap into the button or push the button off the row
  - A row uses fixed widths that add up to more than the screen, so the trailing button is cut
PASS/ACCEPT when:
  - At the smallest supported width and largest text size, text and actions do not overlap and each action stays tappable
  - Row where the text is Expanded and the action keeps its intrinsic width
  - Row that wraps or stacks below a width breakpoint
Runtime check: Set the device to 320 pt width with the largest text size and open cart rows, product cards and list rows that show a price with an action. Confirm no overlap and that the action remains tappable.
Exceptions:
  - Rows that are only shown on tablet or desktop widths
Full procedure and acceptance criteria: `qualityguard rules explain UI-TXT-002`

## UI-TXT-003 Changing button labels do not shift the layout
low | conditional | fix risk low | autofix none | requires: none | confirm: The app changes button labels during loading or submission
Intent: Prevent a button whose label changes (Save to Saving...) from resizing and moving the controls around it.
Checks:
  - Find buttons whose label switches between states of different length
  - Check whether the button width or height changes with the label
  - Check whether neighbouring controls move when the label changes
Mode: ai-assisted. Look in: Flutter: ElevatedButton child switched between Text and other text with different length, no constraints or minimumSize in lib/**/*.dart | SwiftUI: Button label conditional on state with no frame(minWidth:) in **/*.swift | Compose: Button Text switched by state with no Modifier.widthIn in **/*.kt | Web: button text ternary with no min-width in **/*.tsx
FAIL when:
  - A button label changes to a longer state text and the button resizes so neighbouring controls move under the pointer
  - A status text swap changes the line count and pushes the controls below it down
PASS/ACCEPT when:
  - Label changes keep the layout stable at every state
  - Button with a minimum width that fits the longest state label
  - Spinner that replaces the label without changing the button size
Runtime check: Trigger a save on a form with a button next to another control. Confirm the button size and the position of the neighbouring control do not change when the label changes.
Exceptions:
  - Buttons that resize by design with a single state change while no other control is near
Full procedure and acceptance criteria: `qualityguard rules explain UI-TXT-003`

## UX-INT-004 Scroll position holds during data refresh
low | conditional | fix risk low | autofix none | requires: none | confirm: The app refreshes or updates a long list while the user is scrolled
Intent: Keep a long list's position when a background refresh or unrelated state change rebuilds it.
Checks:
  - Find scroll controllers and list widgets rebuilt in response to unrelated state
  - Check whether the controller is created inside build()
  - Check whether keys or list identity change on each rebuild
Mode: ai-assisted. Look in: Flutter: ScrollController() created inside build, ListView with key: UniqueKey() or a new PageStorageKey on rebuild in lib/**/*.dart | SwiftUI: List with .id() changed on every state update in **/*.swift | Compose: LazyColumn with rememberLazyListState inside a conditional or keyed to changing data in **/*.kt | React: list key from Date.now() or Math.random(), component remount on parent state in **/*.tsx
FAIL when:
  - A list scrolls back to the top when a background refresh or state update rebuilds it with new keys or a new controller
PASS/ACCEPT when:
  - Background refreshes leave the scroll offset unchanged
  - Scroll controller held in state and list items keyed by id
  - Reset to top on a user-initiated filter change
Runtime check: On a long list, scroll to the middle and trigger a background refresh or an unrelated state change on the screen. Confirm the scroll position is kept when the data set is unchanged.
Exceptions:
  - A filter or sort change that deliberately returns to the top
Full procedure and acceptance criteria: `qualityguard rules explain UX-INT-004`

## UX-INT-007 Late-loading content does not move controls under the pointer
medium | conditional | fix risk moderate | autofix none | requires: none | confirm: The screen loads banners, images or lists after the first frame
Intent: Prevent content that arrives after first paint from moving a control just before the user taps it.
Checks:
  - Find banners, images, ads or list items inserted above or among interactive controls after load
  - Check whether media and images reserve their dimensions
  - Check whether inserted content pushes a control the user is likely to tap
Mode: ai-assisted. Look in: Flutter: conditional banner or widget inserted above a list after a Future completes; Image.network without width or height in lib/**/*.dart | SwiftUI: content inserted above a Button after async load in **/*.swift | Web: img without width and height attributes, injected banner or ad container without min-height in **/*.tsx, **/*.html
FAIL when:
  - A banner, image or list item inserted above a button after first paint moves the button so the next tap activates a different control
  - Images or fonts without reserved dimensions shift text and buttons when they load
PASS/ACCEPT when:
  - Late content never moves a visible control the user is about to tap
  - Reserved slot or skeleton with the final dimensions
  - Content inserted below the viewport
Runtime check: Open the screen with an empty cache and a slow network. Watch the layout while content loads and confirm the control the user taps has not moved.
Exceptions:
  - Content inserted in response to a user action
Full procedure and acceptance criteria: `qualityguard rules explain UX-INT-007`

## UX-INT-008 Horizontal carousels show that more content exists
low | recommendation | fix risk low | autofix none | requires: none | confirm: The app has horizontal carousels, rows or paged lists
Intent: Let users discover that a horizontal row continues beyond the screen edge.
Checks:
  - Find horizontal lists and carousels with content beyond the visible width
  - Check for a peeking item, page indicator or next control
  - Check whether important content is only reachable by the horizontal gesture
Mode: ai-assisted. Look in: Flutter: ListView(scrollDirection: Axis.horizontal) with padding and no peeking item; PageView without indicator in lib/**/*.dart | SwiftUI: ScrollView(.horizontal) or TabView with page style in **/*.swift | Compose: LazyRow with contentPadding and no peeking item in **/*.kt | Web: overflow-x: auto or scroll with scroll-snap and no indicator in **/*.css, **/*.tsx
FAIL when:
  - A horizontal list of cards ends exactly at the screen edge with no peek, indicator or control, so users do not know more items exist
  - Important content is placed past the visible width of a horizontal scroll with no hint
PASS/ACCEPT when:
  - Horizontal content shows a hint that more exists or is reachable by a visible control
  - Carousel with a peeking next card
  - Carousel with page dots or next and previous controls
Runtime check: Open each screen with a horizontal list. Confirm a cut-off item, indicator or control signals that more content is available.
Exceptions:
  - Carousels that fit the screen width and hold no hidden items
Full procedure and acceptance criteria: `qualityguard rules explain UX-INT-008`
