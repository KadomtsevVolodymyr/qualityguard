# a11y-screen-reader: rule instructions

Generated from the rule registry. Do not edit by hand.

## ACC-SRD-001 Interactive controls have accessible names
high | conditional | fix risk low | autofix conditional | requires: none
Intent: Let screen reader users identify what each control does.
Checks:
  - Find icon-only buttons and custom tappables
  - Check labels or tooltips exist
Mode: ai-assisted. Look in: Icon-only buttons: IconButton without tooltip or semanticLabel in lib/**/*.dart; UIButton or Button with only an image in **/*.swift; IconButton without contentDescription in **/*.kt; button or a with only an svg or icon child and no aria-label in **/*.tsx | Custom tappables: GestureDetector, InkWell, onTap on Container, onClick on div or span in **/*.dart, **/*.tsx | Labels: tooltip:, semanticLabel:, accessibilityLabel, contentDescription, aria-label, aria-labelledby, title
FAIL when:
  - An icon-only control has no label, tooltip, content description or aria-label
  - The name is an icon file name, a code identifier, or an empty string
PASS/ACCEPT when:
  - Every interactive control without visible text has a purpose-describing accessible name
  - Visible text label on the control
  - Name supplied by a shared icon-button component that requires a label prop
  - Decorative controls hidden from assistive technology with an excludeFromSemantics or aria-hidden setting
  - Repeated action labels such as Add to cart inside a card or article whose heading gives the accessible context
Exceptions:
  - Decorative controls hidden from assistive tech
Full procedure and acceptance criteria: `qualityguard rules explain ACC-SRD-001`

## ACC-SRD-002 Roles and states are exposed
high | conditional | fix risk moderate | autofix none | requires: none
Intent: Expose role, selected, checked, expanded and disabled state.
Checks:
  - Inspect custom widgets and gesture detectors
  - Check semantic role and state
Mode: ai-assisted. Look in: Custom widgets: GestureDetector, CustomPaint with onTap, InkWell with custom state, Semantics(button:, checked:, selected:, expanded:) in lib/**/*.dart | Native: accessibilityTraits, accessibilityValue, UIAccessibilityTraits, Modifier.semantics, role in **/*.swift, **/*.kt | Web: role=, aria-checked, aria-selected, aria-expanded, aria-disabled, aria-pressed in **/*.tsx, **/*.vue
FAIL when:
  - A custom toggle or tab has no role or state, so assistive technology reads it as plain text or a generic element
  - A state change (selected, checked, expanded) does not update the exposed value
PASS/ACCEPT when:
  - Custom controls expose role, state and changes to assistive technology
  - Native switch, checkbox, tab or button controls
  - Library widgets that set semantics for role and state
  - Custom control with equivalent semantics declared at the call site
Exceptions:
  - Native controls
Full procedure and acceptance criteria: `qualityguard rules explain ACC-SRD-002`

## ACC-SRD-003 Images and icons are labeled or hidden
medium | conditional | fix risk low | autofix none | requires: none
Intent: Avoid noise from decoration and gaps from meaningful graphics.
Checks:
  - Check semantic exclusion for decoration
  - Check labels for meaningful graphics
Mode: ai-assisted. Look in: Flutter: Image, Image.asset, Image.network, Icon with semanticLabel, ExcludeSemantics, Semantics(image:) in lib/**/*.dart | SwiftUI: Image(decorative:), .accessibilityLabel, .accessibilityHidden in **/*.swift | Compose: Image contentDescription = null or text, Icon contentDescription, Modifier.semantics in **/*.kt | Web: img alt attributes, aria-hidden on decorative svg, role=img with aria-label in **/*.tsx, **/*.html
FAIL when:
  - A decorative image is announced with its file name or a generic label such as 'image'
  - An informative icon or image has no label, so its meaning is not available
PASS/ACCEPT when:
  - Decorative images are skipped and informative images have a concise, meaningful label
  - Decorative image with an empty alt, aria-hidden or excludeFromSemantics
  - Informative image with an alt or semantic label that describes its meaning
  - Text rendered in an image where separate alt text carries the same text (the rule excludes these)
Exceptions:
  - Text rendered in images where alt is separate
Full procedure and acceptance criteria: `qualityguard rules explain ACC-SRD-003`

## ACC-SRD-004 Reading order matches visual order
medium | conditional | fix risk moderate | autofix none | requires: none
Intent: Keep swipe order logical.
Checks:
  - Navigate with screen reader
  - Check traversal order overrides
Mode: runtime. Look in: Flutter: Stack with Positioned children, Semantics sortKey, OrderedTraversalPolicy in lib/**/*.dart | SwiftUI: accessibilitySortPriority, ZStack ordering, overlays in **/*.swift | Android: accessibilityTraversalBefore, accessibilityTraversalAfter, ordering of Views in **/*.kt, **/*.xml | Web: DOM order of content and CSS order or absolute positioning in **/*.tsx, **/*.css
FAIL when:
  - Swipe order jumps across the screen against the visual order
  - Off-screen or hidden elements are reached by swipe
PASS/ACCEPT when:
  - Screen reader order follows visual order and no hidden element is reachable
  - Single-column screens with natural order
  - Framework default order that matches the visual layout
  - Explicit sort keys or traversal orders that match visual order
Runtime check: With VoiceOver or TalkBack on, swipe through each screen with overlays, cards or multi-column layouts. Confirm the reading order matches the visual order and no off-screen item is announced.
Exceptions:
  - Single-column screens
Full procedure and acceptance criteria: `qualityguard rules explain ACC-SRD-004`

## ACC-SRD-005 Dynamic content changes are announced
medium | conditional | fix risk moderate | autofix none | requires: none
Intent: Announce loading results, errors and toasts.
Checks:
  - Find live updates
  - Check live region or announcement API
Mode: ai-assisted. Look in: Web: aria-live, role=status, role=alert, aria-atomic in **/*.tsx, **/*.html | Flutter: Semantics(liveRegion: true), SemanticsService.announce in lib/**/*.dart | iOS: UIAccessibility.post(notification: .announcement), AccessibilityNotification.Announcement in **/*.swift | Android: announceForAccessibility, View.setAccessibilityLiveRegion, AccessibilityEvent in **/*.kt, **/*.java
FAIL when:
  - A save error or result appears on screen with no live region, alert or announcement
  - The same message is announced twice, or background polling announces every tick
PASS/ACCEPT when:
  - Important dynamic updates are announced once and focus is not moved
  - Live region or alert role on the status area
  - Explicit announcement call for a transient result
  - Library snackbar that announces its own content
Exceptions:
  - Silent decorative updates
Full procedure and acceptance criteria: `qualityguard rules explain ACC-SRD-005`

## ACC-SRD-006 Headings and landmarks structure screens
medium | conditional | fix risk low | autofix conditional | requires: none
Intent: Allow users to jump between sections.
Checks:
  - Check heading semantics
  - Navigate by headings
Mode: ai-assisted. Look in: Flutter: Semantics(header: true), AppBar title, Text with headingLevel in lib/**/*.dart | SwiftUI: .accessibilityAddTraits(.isHeader), navigationTitle in **/*.swift | Compose: Modifier.semantics { heading() }, TopAppBar title in **/*.kt | Web: h1 to h6, role=heading with aria-level, main, nav, header, footer, aside landmarks in **/*.tsx, **/*.html
FAIL when:
  - Section titles are plain text, so headings cannot be navigated by assistive technology
  - A web page has no h1 or main landmark
PASS/ACCEPT when:
  - Screen title and section titles are headings, and web pages have a title and landmarks
  - Platform navigation title marked as a heading by the framework
  - Very short screens listed as an exception
  - Heading elements or roles with logical levels
Exceptions:
  - Very short screens
Full procedure and acceptance criteria: `qualityguard rules explain ACC-SRD-006`

## ACC-SRD-007 Form fields expose labels and errors
high | conditional | fix risk moderate | autofix none | requires: editableTextInput
Intent: Associate labels, hints and errors with inputs.
Checks:
  - Inspect field semantics
  - Test error announcement
Mode: ai-assisted. Look in: Flutter: TextField and TextFormField with labelText, hintText, errorText, Semantics(label:) in lib/**/*.dart | SwiftUI: TextField with label parameter, .accessibilityLabel, accessibilityHint in **/*.swift | Compose: OutlinedTextField label, supportingText, isError in **/*.kt | Web: label for=, aria-labelledby, aria-describedby, aria-required, aria-invalid, required in **/*.tsx, **/*.html
FAIL when:
  - An input has only a placeholder or hint and no associated label
  - An error is shown visually but is not associated with its field
PASS/ACCEPT when:
  - Each field has an associated label, hint, error and required state read together with the field
  - Visible label element associated with the input
  - Floating label that stays visible or is associated with the input
  - Native form controls with a label association
Exceptions:
  - No documented exceptions beyond platform-standard behavior
Full procedure and acceptance criteria: `qualityguard rules explain ACC-SRD-007`

## ACC-SRD-008 Grouped content is read as a unit
low | conditional | fix risk low | autofix conditional | requires: none
Intent: Merge row content to avoid fragmented traversal.
Checks:
  - Check list item semantics
  - Test swipe count
Mode: ai-assisted. Look in: Flutter: ListTile, Card with multiple Text children, MergeSemantics, Semantics(container:) in lib/**/*.dart | SwiftUI: .accessibilityElement(children: .combine), .accessibilityElement(children: .ignore) in **/*.swift | Compose: Modifier.semantics(mergeDescendants = true), Row with clickable in **/*.kt | Web: li, article, card components with multiple text nodes and one link in **/*.tsx
FAIL when:
  - A card with a title, subtitle and single action takes several swipes to read, with the title and subtitle announced separately
  - Merging a row hides an action button that is needed to use the row
PASS/ACCEPT when:
  - Rows read as one coherent unit and their actions remain reachable
  - Row merged into one element whose label combines its text, with a primary action
  - Row with several independent actions kept as separate focus stops (listed exception)
  - Framework list tile that merges its own title and subtitle
Exceptions:
  - Rows with several independent actions
Full procedure and acceptance criteria: `qualityguard rules explain ACC-SRD-008`

## ACC-SRD-009 Custom actions replace hidden gestures
medium | conditional | fix risk moderate | autofix none | requires: none
Intent: Offer accessible alternatives to swipe and long-press.
Checks:
  - Find swipe and long-press actions
  - Check custom actions
Mode: ai-assisted. Look in: Swipe actions: Dismissible, SwipeAction, swipeActions, UISwipeActionsConfiguration, SwipeToDismiss, DragGestureRecognizer in **/*.dart, **/*.swift, **/*.kt | Long press: onLongPress, LongPressGestureRecognizer, combinedClickable onLongClick in **/*.dart, **/*.swift, **/*.kt | Custom accessibility actions: customActions, accessibilityCustomActions, Modifier.semantics customActions, Semantics(onTap, onDismiss) in **/*.dart, **/*.swift, **/*.kt
FAIL when:
  - A swipe-to-delete action has no accessible alternative
  - A long-press menu has no equivalent reachable by assistive technology or keyboard
PASS/ACCEPT when:
  - Each gesture action has an accessible alternative that performs the same operation
  - Visible button or menu equivalent of the gesture
  - Custom accessibility action that performs the same operation
  - Framework swipe action that exposes its actions to assistive technology
Exceptions:
  - Gestures duplicated by visible buttons
Full procedure and acceptance criteria: `qualityguard rules explain ACC-SRD-009`

## ACC-SRD-010 Page title and language are declared
medium | conditional | fix risk low | autofix none | requires: webUi
Intent: Give pages a meaningful title and language attribute.
Checks:
  - Check title and lang
  - Test route changes
Mode: ai-assisted. Look in: Document title: <title> in **/*.html, document.title, next/head Head title, metadata export title in **/*.tsx, **/*.ts, helmet or vue-meta in **/*.vue | Language: <html lang="...">, lang attribute in layout files, html lang via i18n configuration | Route titles: per-route title handling in routers and page components
FAIL when:
  - Every view shares the same generic title, or the title is missing
  - The html element has no lang attribute, or the attribute does not match the content language
PASS/ACCEPT when:
  - Each route has a unique, descriptive title and the lang attribute matches the content
  - Title set per route by the framework metadata API
  - lang attribute set from the active locale configuration
Exceptions:
  - No documented exceptions beyond platform-standard behavior
Full procedure and acceptance criteria: `qualityguard rules explain ACC-SRD-010`

## ACC-TXT-004 Truncated text still exposes its full value to assistive technology
medium | conditional | fix risk low | autofix none | requires: none | confirm: The app truncates visible text that carries information
Intent: Make sure a screen reader reads the full value even when the screen shows it cut off.
Checks:
  - Find truncated values that have a custom accessibility label, aria-label, semantics label or content description
  - Check whether the label is built from the visible truncated text or omits the amount or meaning
  - Check the native behaviour of the truncated widget before reporting
Mode: ai-assisted. Look in: Flutter: Semantics(label:) or Tooltip(message:) built from a substring or truncated text in lib/**/*.dart | SwiftUI: accessibilityLabel built from a prefix of the displayed value in **/*.swift | Compose: contentDescription or semantics { contentDescription = } built from truncated text in **/*.kt | Web/React: aria-label or title built from a slice(...) of the visible string in **/*.tsx
FAIL when:
  - A visually truncated value has an accessibility label built from the visible truncated string, so a screen reader reads a cut-off price or sentence
  - An ellipsized value has a fixed label that omits the amount or the meaning
PASS/ACCEPT when:
  - The spoken value for every truncated element matches the full information
  - Accessibility label that carries the full value while the visible text is truncated
  - Native text widget with an ellipsis, where the platform reads the full string
Runtime check: Turn on VoiceOver or TalkBack and focus a truncated price, title and message. Confirm the spoken text includes the full value.
Exceptions:
  - Decorative text truncated with no information lost
Full procedure and acceptance criteria: `qualityguard rules explain ACC-TXT-004`

## ACC-TXT-005 Expand and read-more controls have distinct labels
low | conditional | fix risk low | autofix none | requires: none | confirm: The app shows repeated read-more or expand controls in lists
Intent: Let screen reader users tell which item a read-more or expand control belongs to.
Checks:
  - Find expand, more and read-more controls inside repeated items
  - Check whether each control has an accessible name that includes the item context
  - Check for icon-only expand controls with no name
Mode: ai-assisted. Look in: Flutter: TextButton(child: Text('More')) or Text('Read more') inside ListView builders without Semantics in lib/**/*.dart | SwiftUI: Button('Show more') repeated in List rows without accessibilityLabel in **/*.swift | Compose: TextButton or IconButton with 'Show more' or an icon inside items without contentDescription in **/*.kt | Web/React: button or a element with text 'Read more' or '...' inside map() output in **/*.tsx
FAIL when:
  - Several identical Read more controls inside a list give screen reader users no way to tell which item each one expands
  - An expand control is an icon or ellipsis with no accessible name
PASS/ACCEPT when:
  - Each repeated expand control names its item and is announced clearly
  - Expand control with a contextual name such as Read more about the order title
  - Native disclosure element whose name includes the item title
Runtime check: Focus each read-more control in a list with VoiceOver or TalkBack. Confirm the spoken name identifies the item.
Exceptions:
  - A single expand control on a screen with no other similar control
Full procedure and acceptance criteria: `qualityguard rules explain ACC-TXT-005`
