# ux-gestures-touch: rule instructions

Generated from the rule registry. Do not edit by hand.

## UX-GST-001 Gestures have visible alternatives
medium | conditional | fix risk moderate | autofix none | requires: none
Intent: Make gestures discoverable and replaceable.
Checks:
  - Find swipe, pinch, rotate, long-press, drag and edge-swipe gesture handlers
  - For each gesture-only action, find a visible control, menu item or accessibility custom action that performs the same action
  - Flag any action reachable only by gesture
Mode: ai-assisted. Look in: Dart: GestureDetector, Dismissible, onHorizontalDragEnd, onVerticalDragUpdate, onScaleUpdate, Slidable | Swift: .gesture, DragGesture, .swipeActions, UISwipeGestureRecognizer, UIPinchGestureRecognizer | Kotlin/Compose: pointerInput, detectDragGestures, draggable, SwipeToDismissBox; Android Views: GestureDetector, ScaleGestureDetector, OnTouchListener | Web/React: onTouchStart, onPointerDown with swipe logic, Hammer.js, react-swipeable, Pointer Events handlers
FAIL when:
  - Delete, archive or reorder is only reachable by swipe or drag with no button, menu or accessibility action
  - Pinch or rotate is the only way to change a value with no control
PASS/ACCEPT when:
  - Each gesture action has a visible button, menu item or accessibility action performing the same behavior
  - Gesture handlers only implement platform-standard scroll, navigation or refresh
  - Visible delete, reorder or archive button alongside the swipe action
  - Accessibility custom actions (Semantics customSemanticsActions, accessibilityActions) that mirror the gesture
  - Gesture used only for scroll, back navigation or pull-to-refresh that the platform already provides
Exceptions:
  - Platform-standard gestures such as scroll, back swipe and pull-to-refresh
  - Drawing, map and canvas surfaces where the gesture is the primary interface and key actions still have visible controls
Full procedure and acceptance criteria: `qualityguard rules explain UX-GST-001`

## UX-GST-002 Gesture conflicts with system gestures
medium | conditional | fix risk moderate | autofix none | requires: none
Intent: Avoid overriding system edge gestures.
Checks:
  - Find custom gesture recognizers that start in the left or right screen edge or the top and bottom system edges
  - Check whether those areas are excluded from the system gesture (Android gesture navigation) or the custom gesture yields to the system back and home gestures
  - Check iOS interactive pop and Control Center edge areas are not overridden without an opt-out
Mode: ai-assisted. Look in: Android: setSystemGestureExclusionRects, systemGestureExclusionRects, View.setSystemGestureExclusionRects, Compose systemGestureExclusion, HorizontalPager or Dismissible at full width | iOS: UIScreenEdgePanGestureRecognizer, interactivePopGestureRecognizer, full-width DragGesture or horizontal swipe handlers, Control Center or home indicator areas | Flutter: GestureDetector or Dismissible with full-width horizontal drag, PageView at screen edges, SystemGestureExclusion helpers
FAIL when:
  - Full-width horizontal drag handler on a screen that consumes the back-swipe start region with no exclusion rect
  - interactivePopGestureRecognizer disabled on a pushed screen with no explicit close control
PASS/ACCEPT when:
  - Custom edge-area gestures declare system exclusion rects or inset from the edges
  - Back gesture works on all pushed screens or is intentionally replaced with a visible close control
  - Gesture region inset from the screen edges by a margin larger than the system gesture zone
  - Exclusion rects declared for the specific custom gesture area
Exceptions:
  - Fullscreen games and immersive media where the app intentionally owns the edges and the screen documents it
Full procedure and acceptance criteria: `qualityguard rules explain UX-GST-002`

## UX-GST-003 Tap feedback is visible
low | conditional | fix risk low | autofix conditional | requires: none
Intent: Show pressed state.
Checks:
  - Find custom tappable containers and controls (GestureDetector, onTap on a container, custom views with click handlers)
  - Check each shows a pressed, highlighted or ripple state while the pointer or finger is down
  - Check native controls that already show their own pressed state are not flagged
Mode: ai-assisted. Look in: Dart: GestureDetector with onTap on a Container, InkWell without highlightColor or splashColor, onTapDown without visual change | Swift: custom views with onTapGesture and no ButtonStyle, UIView with addGestureRecognizer and no highlight | Compose: Modifier.clickable or pointerInput on a Box without indication; Android Views: setOnClickListener on a plain View without foreground ripple | Web/CSS: div or span with onClick and no :active, :hover or :focus-visible style, cursor: pointer without a press style
FAIL when:
  - Custom container with a tap handler uses GestureDetector and no highlight, ripple or style change while pressed
  - Web clickable element with onClick and no :active or :focus-visible style
PASS/ACCEPT when:
  - Each custom tappable element changes appearance on press through ripple, highlight or pressed style
  - Taps on native or library controls keep their built-in feedback
  - InkWell, ripple, Modifier.indication, UIButton highlight or the platform button style
  - Pressable with a pressed style, or a :active rule in shared button styles
Exceptions:
  - Native controls whose pressed state is provided by the platform (UIButton, Material buttons, native list rows)
Full procedure and acceptance criteria: `qualityguard rules explain UX-GST-003`

## UX-GST-004 Pointer cancel and drag-away
medium | conditional | fix risk moderate | autofix none | requires: none
Intent: Allow cancel by dragging off.
Checks:
  - Find controls whose side effect runs on pointer or finger down (onTapDown, onPointerDown, touchstart, mousedown, onPress with a press handler, DragGesture onChanged)
  - Check actions that trigger on release run only when the release happens inside the control
  - Check whether dragging off the control before release cancels the action
Mode: ai-assisted. Look in: Dart: onTapDown, onLongPressDown, onPanDown, onPointerDown, Listener widget with onPointerDown, GestureDetector onTapDown | Swift: DragGesture(minimumDistance: 0).onChanged or onEnded logic that acts on press, onLongPressGesture with a press handler | Compose: pointerInput with onPress or awaitPointerEventScope that acts on down, Modifier.clickable runs on release | Web/React: onMouseDown, onPointerDown, onTouchStart calling an action; onClick is release-based
FAIL when:
  - A destructive or submit action runs in onTapDown or onPointerDown with no release-based cancel
  - touchstart or mousedown triggers the navigation or submit that is expected to fire on click
PASS/ACCEPT when:
  - Action is bound to tap, click or tap-up handlers that do not fire when the pointer leaves the control
  - Down handlers only change visual state
  - Button, InkWell or native control that fires its action on up inside its bounds
  - Press-and-hold control with a visible cancel path that is documented as intentional
Exceptions:
  - Immediate toggles such as switches and checkboxes whose state change is reversible and shown at once
  - Hold-to-act controls such as press-and-hold recording, which must show a visible cancel path
Full procedure and acceptance criteria: `qualityguard rules explain UX-GST-004`

## UX-GST-005 Multi-finger gestures not required
medium | conditional | fix risk moderate | autofix none | requires: none
Intent: Single-pointer alternative for complex gestures.
Checks:
  - Find actions that require two or more fingers or pointers (pinch, rotate, multi-touch, two-finger swipe)
  - For each, find a single-pointer alternative such as a button, slider, +/- control or double-tap
  - Flag multi-touch as the only path
Mode: ai-assisted. Look in: Dart: onScaleStart, onScaleUpdate, ScaleGestureRecognizer, InteractiveViewer with no buttons nearby | Swift: UIPinchGestureRecognizer, UIRotationGestureRecognizer, MagnificationGesture, RotationGesture | Kotlin/Android: ScaleGestureDetector, RotationGestureDetector, pointerCount checks, Modifier.transformable, pointerInput multi-pointer | Web: touches.length checks, gesturestart/gesturechange, pinch handlers in Pointer Events
FAIL when:
  - Rotate or pinch-only adjustment with no button, slider or single-pointer equivalent
  - Two-finger swipe as the only way to switch view or mode
PASS/ACCEPT when:
  - Each multi-touch action has a single-pointer control performing the same action
  - Pinch is an enhancement on top of a visible control
  - Zoom in and zoom out buttons or a zoom slider next to the pinch handler
  - Double-tap to zoom in InteractiveViewer or image viewer implementations
Exceptions:
  - Maps and image viewers that offer double-tap zoom or zoom buttons as the single-pointer alternative
  - Drawing tools where multi-touch is an optional refinement
Full procedure and acceptance criteria: `qualityguard rules explain UX-GST-005`

## UX-GST-006 Nested scroll conflicts
low | conditional | fix risk moderate | autofix none | requires: none
Intent: Avoid horizontal and vertical conflicts.
Checks:
  - Find nested scroll containers: a horizontal list or pager inside a vertical scroll, or the reverse
  - Check each axis drag reaches the intended container
  - Check the outer scroll is not stopped mid-gesture by an inner horizontal control
Mode: runtime. Look in: Dart: ListView or PageView inside Column or SingleChildScrollView, NestedScrollView, horizontal ListView inside vertical ScrollView | Swift: ScrollView(.horizontal) inside ScrollView(.vertical), TabView with page style inside a scroll view | Kotlin/Compose: LazyRow inside Column with verticalScroll, HorizontalPager inside LazyColumn | Web: overflow-x and overflow-y containers nested, scroll-snap containers inside scrolling pages
FAIL when:
  - Vertical drags that start over a horizontal carousel do not scroll the outer page
  - Horizontal scroll inside a page is blocked by a vertical gesture recognizer
PASS/ACCEPT when:
  - Each axis scrolls the container it starts in and the outer page scrolls on vertical drags over carousels
  - No nested container traps the user in the observed run
  - Inner horizontal carousel that lets vertical drags pass to the outer scroll
  - Nested scroll views coordinated by the platform or a library with documented behavior
Runtime check: On a screen with a horizontal list, carousel or pager inside a vertical scroll, drag horizontally inside the inner area and vertically inside the inner area on a device or emulator. Record which container moves for each drag. Fail if a vertical drag over the inner area does not scroll the outer page, or if a horizontal drag scrolls the outer page instead of the carousel.
Exceptions:
  - Platform-standard nested scroll behavior the framework handles (for example nested scroll views with coordinated scroll)
Full procedure and acceptance criteria: `qualityguard rules explain UX-GST-006`

## UX-GST-007 Haptics are optional and meaningful
informational | optional | fix risk low | autofix conditional | requires: none
Intent: Use haptics sparingly.
Checks:
  - Find every haptic call (haptic feedback, vibration, impact or notification generators)
  - Map each call to the user action it reinforces
  - Flag haptics on passive events such as scroll ticks, every keystroke, timers or routine state updates
Mode: ai-assisted. Look in: Dart: HapticFeedback.lightImpact, mediumImpact, heavyImpact, selectionClick, vibrate | Swift: UIImpactFeedbackGenerator, UINotificationFeedbackGenerator, UISelectionFeedbackGenerator, CHHapticEngine, sensoryFeedback | Android/Kotlin: performHapticFeedback, Vibrator, VibrationEffect, HapticFeedbackConstants | Web: navigator.vibrate
FAIL when:
  - Haptic fires inside a scroll listener or on every text change
  - Haptic fires on a timer or background event without user action
PASS/ACCEPT when:
  - Every haptic call sits in a handler for a user action or an outcome of one
  - Haptic calls are infrequent and not repeated on continuous input
  - Selection click when a picker or toggle value changes as a result of user action
  - Notification haptic on success or error of a user-initiated action
Exceptions:
  - Platform-default haptics the app does not call explicitly (system keyboard clicks, system switches)
Full procedure and acceptance criteria: `qualityguard rules explain UX-GST-007`

## UX-GST-008 Long press has a discoverable path
low | conditional | fix risk low | autofix conditional | requires: none
Intent: Do not hide key actions behind long press.
Checks:
  - Find long-press handlers and context menus
  - For each long-press action, find a visible control or menu entry that performs the same action
  - Check any long-press-only action has a visible hint or a documented accessibility alternative
Mode: ai-assisted. Look in: Dart: onLongPress, onLongPressStart, GestureDetector longPress, InkWell onLongPress, showMenu or PopupMenuButton | Swift: .onLongPressGesture, UILongPressGestureRecognizer, .contextMenu | Kotlin/Compose: combinedClickable with onLongClick, Modifier.combinedClickable, ContextMenu or DropdownMenu | Web: oncontextmenu, contextmenu handlers, long-press timers on touchstart
FAIL when:
  - Delete, share, edit or move is reachable only by long press with no visible control or accessibility action
  - Long press is the only way to enter a selection mode with no visible entry point
PASS/ACCEPT when:
  - Each long-press action has a visible control or menu entry
  - Long press is a shortcut and the primary path remains visible
  - Overflow or three-dot menu with the same action
  - Long press that duplicates a visible button as a shortcut
Exceptions:
  - Context menus where the primary actions are also visible on screen
Full procedure and acceptance criteria: `qualityguard rules explain UX-GST-008`

## UX-INT-001 Adjacent tap areas do not steal each other's taps
medium | conditional | fix risk moderate | autofix none | requires: none | confirm: The app has rows or cards that contain their own buttons
Intent: Keep each tap on the control the user aimed at when a row and a button both respond to taps.
Checks:
  - Find rows or cards with a tap handler that contain an inner button, switch or chip
  - Find transparent or absolutely positioned layers that overlap a control
  - Check which handler receives taps in the overlap
Mode: ai-assisted. Look in: Flutter: InkWell or GestureDetector wrapping a Row that contains IconButton, Switch or Chip in lib/**/*.dart; Stack with Positioned; AbsorbPointer or IgnorePointer | SwiftUI: onTapGesture on a container with a Button inside; ZStack with contentShape overlays in **/*.swift | Compose: Modifier.clickable on a Row containing IconButton; Box with pointerInput above controls in **/*.kt | Web: onClick on li or card containing button without stopPropagation; absolutely positioned overlay with z-index in **/*.tsx, **/*.css
FAIL when:
  - A row's tap handler and an inner delete or favourite button overlap so a tap on the button also opens the row
  - A transparent layer above a list absorbs taps meant for a button beneath it
PASS/ACCEPT when:
  - Taps on inner controls run only the control's action and taps on the rest of the row run the row action
  - Inner button that uses its own tap handler, so the row handler does not run for taps on the button
  - Overlay that is intentionally above a control and handles its own taps
Runtime check: Tap the inner button of a row at its centre and at its edges. Confirm only the button's action runs.
Exceptions:
  - Overlaps where the inner control intentionally sits on top and has its own hit handling
Full procedure and acceptance criteria: `qualityguard rules explain UX-INT-001`

## UX-INT-013 The same action behaves the same on every screen
low | recommendation | fix risk moderate | autofix none | requires: none | confirm: The app has more than one list or screen for the same kind of item
Intent: Use one interaction for one action so users do not have to guess which gesture a screen expects.
Checks:
  - Find the same action (open, favourite, delete, share) on several screens or lists
  - Compare the gesture bound to it (tap, long press, swipe, double tap)
  - Check whether a visible hint explains a non-default gesture
Mode: ai-assisted. Look in: Flutter: onTap versus onLongPress or Dismissible on rows of the same entity in different files under lib/**/*.dart | SwiftUI: onTapGesture versus contextMenu or swipeActions on the same entity in **/*.swift | Compose: clickable versus combinedClickable on the same entity rows in **/*.kt | Web: onClick versus onDoubleClick or contextmenu on the same entity rows in **/*.tsx
FAIL when:
  - The same action is triggered by a tap on one screen and by a long press or swipe on another with no visible hint
  - Tapping an item opens its details on one screen but selects it on another
PASS/ACCEPT when:
  - Each action uses one gesture per entity type across screens
  - One shared list-item component used everywhere for the entity
  - Different gestures for different actions that each have a visible label
Runtime check: Open two lists of the same entity type and perform open, favourite and delete in each. Confirm each action uses the same gesture.
Exceptions:
  - Different actions in different contexts with visible labels
Full procedure and acceptance criteria: `qualityguard rules explain UX-INT-013`

## UX-INT-015 Long-press text selection and context menus do not conflict
low | recommendation | fix risk low | autofix none | requires: none | confirm: The app has long-press or context menus on items with readable text
Intent: Let users select and copy text inside an item that also has a long-press menu.
Checks:
  - Find items with a long-press menu or context action that contain selectable text
  - Check whether long press on the text opens the menu and blocks selection
  - Check for a Copy action in the menu or a detail view with selectable text
Mode: ai-assisted. Look in: Flutter: GestureDetector or InkWell with onLongPress wrapping SelectableText or Text in lib/**/*.dart | SwiftUI: contextMenu on Text without .textSelection(.enabled) in **/*.swift | Compose: combinedClickable with onLongClick on rows containing non-selectable Text in **/*.kt | Web: contextmenu handler calling preventDefault on text containers in **/*.tsx
FAIL when:
  - A list item has a long-press menu and text inside it cannot be selected or copied, and no Copy action exists
PASS/ACCEPT when:
  - Item text can be copied by selection or by a menu action
  - Long-press menu with a Copy action
  - Selectable text in a detail view reached by tap
Runtime check: Long-press in the middle of a word inside a list item that has a context menu. Confirm either text selection works or the menu offers Copy.
Exceptions:
  - Items with no selectable text content
Full procedure and acceptance criteria: `qualityguard rules explain UX-INT-015`
