# a11y-visual-design: rule instructions

Generated from the rule registry. Do not edit by hand.

## ACC-VIS-001 Text contrast meets minimum
high | conditional | fix risk low | autofix conditional | requires: none
Intent: Make text readable against its background.
Checks:
  - Measure contrast of text and backgrounds
  - Check states
Mode: ai-assisted. Look in: Colour tokens: ThemeData, ColorScheme, Colors.* in lib/**/*.dart; UIColor and asset colours in **/*.swift and .xcassets; Color and MaterialTheme in **/*.kt; CSS custom properties and hex values in **/*.css, **/*.scss, theme files | Text styles: TextStyle color, Text color, foregroundColor, color: in component files | Backgrounds: Container color, Scaffold backgroundColor, surface and card tokens
FAIL when:
  - A text colour and its actual background give a ratio below 4.5:1 for normal text or 3:1 for large text, computed from the values in code
  - Text on a component surface fails in dark mode or in a hover or pressed state
PASS/ACCEPT when:
  - Every text colour pair reviewed meets the threshold in each theme and state
  - Pairs that meet the ratio in every theme variant
  - Disabled and decorative text, which the rule excludes
  - Token pairs already verified by a design-token contrast audit, cited by file
Exceptions:
  - Disabled and decorative text
Full procedure and acceptance criteria: `qualityguard rules explain ACC-VIS-001`

## ACC-VIS-002 Non-text contrast for controls
medium | conditional | fix risk low | autofix none | requires: none
Intent: Make control boundaries and icons visible.
Checks:
  - Measure icon and border contrast
  - Check focus indicators
Mode: ai-assisted. Look in: Icons: Icon color, ImageIcon tint, svg fill or stroke, Image asset colours in **/*.dart, **/*.swift, **/*.kt, **/*.tsx, **/*.css | Control boundaries: OutlineInputBorder, border, BorderSide, stroke colours on inputs, checkboxes, toggles and buttons | Focus indicators: focus ring colours (see ACC-FOC-002)
FAIL when:
  - A meaningful icon or input border is below 3:1 against its adjacent background, and the control is not identifiable by any other cue
  - A checkbox or toggle outline is too faint to see in one theme
PASS/ACCEPT when:
  - Meaningful icons and control boundaries reach 3:1 against adjacent colours in each theme
  - Input or control boundary at 3:1 or higher against its adjacent colour
  - Control identified by its filled shape or text label, so the boundary is not the only cue
  - Disabled controls listed as an exception
Exceptions:
  - Disabled controls
Full procedure and acceptance criteria: `qualityguard rules explain ACC-VIS-002`

## ACC-VIS-003 Information is not conveyed by color alone
medium | conditional | fix risk low | autofix none | requires: none
Intent: Add text, icon or shape to color cues.
Checks:
  - Find status colors
  - Grayscale view
Mode: ai-assisted. Look in: Status colours: error, success, warning, red, green, amber colours used for state in **/*.dart, **/*.swift, **/*.kt, **/*.tsx, **/*.css | Charts: series colour mapping in chart configuration (fl_chart, Charts, MPAndroidChart, recharts, chart.js) | Validation and badges: error colour on fields, status chips, dot indicators
FAIL when:
  - A status or error is indicated only by a red or green colour with no text, icon or shape
  - Chart series are distinguishable only by colour, with no legend, marker or label
PASS/ACCEPT when:
  - Each status, error, selection and chart series has a non-colour cue
  - Error state with an icon or text message as well as a colour
  - Status chip with text, and a colour accent
  - Chart with a legend plus distinct markers or dash patterns
  - Decorative colour listed as an exception
Exceptions:
  - Decorative color
Full procedure and acceptance criteria: `qualityguard rules explain ACC-VIS-003`

## ACC-VIS-004 Text can be resized without loss
medium | conditional | fix risk moderate | autofix none | requires: none
Intent: Support 200 percent scaling.
Checks:
  - Scale text to maximum
  - Check truncation
Mode: runtime. Look in: Fixed text sizes: fontSize in px, fixed heights on text containers in lib/**/*.dart, **/*.css; fixed frame heights for text in **/*.swift; fixed dp or px heights in **/*.kt, **/*.xml | Scale caps: textScaler clamps, maxFontSize, dynamicTypeSize limits, font scale limits in code | Overflow handling: overflow hidden, clipped containers, maxLines, lineLimit
FAIL when:
  - At 200 percent text, text is clipped, overlaps other content, or a control becomes unreachable
  - A fixed-height container hides text that is needed to use the control
PASS/ACCEPT when:
  - At 200 percent text, content and every function remain available
  - Text in flexible or scrollable containers that reflows at 200 percent
  - Captions in media, listed as an exception
  - A justified scale cap on a non-essential label
Runtime check: Set the system or browser text size to 200 percent (or the largest step at which the layout is tested) and open each main screen. Confirm all text is readable, no content or control is lost, and forms remain usable.
Exceptions:
  - Captions in media
Full procedure and acceptance criteria: `qualityguard rules explain ACC-VIS-004`

## ACC-VIS-005 Touch target size
medium | conditional | fix risk low | autofix none | requires: none
Intent: Meet minimum target size.
Checks:
  - Measure controls
Mode: ai-assisted. Look in: Flutter: IconButton, InkWell, GestureDetector, minimumSize, padding, SizedBox in lib/**/*.dart | SwiftUI: Button frame, contentShape, .frame(minWidth:) in **/*.swift | Compose: IconButton, Modifier.minimumInteractiveComponentSize, Modifier.size in **/*.kt | Web: button, a, input, checkbox CSS width, height and padding in **/*.css, **/*.tsx
FAIL when:
  - A control's hit area is below 24 by 24 CSS px (or platform equivalent) and no hit-area extension or spacing applies
  - Two adjacent small targets have no spacing
PASS/ACCEPT when:
  - Each control meets the minimum size or has extended hit area or spacing
  - Target at least 24 by 24 CSS px (or the platform equivalent) with no extra spacing needed
  - Target smaller than 24 px with adjacent spacing that meets the spacing exception
  - Inline text links listed as an exception
Exceptions:
  - Inline text links
Full procedure and acceptance criteria: `qualityguard rules explain ACC-VIS-005`

## ACC-VIS-006 Respect bold text and high contrast settings
informational | optional | fix risk moderate | autofix none | requires: none
Intent: Honor system display accessibility settings.
Checks:
  - Enable bold text and increase contrast
Mode: ai-assisted. Look in: Flutter: MediaQuery.boldTextOf, MediaQuery.highContrastOf, FontWeight overrides, TextStyle fontWeight fixed in lib/**/*.dart | iOS: UIAccessibility.isBoldTextEnabled, isDarkerSystemColorsEnabled, legibilityWeight, colorSchemeContrast in **/*.swift | Android: fontWeight adjustments, high-contrast theme checks in **/*.kt
FAIL when:
  - Text uses a fixed weight that ignores the system bold setting, and no framework adaptation applies
  - Increased-contrast setting is ignored on a screen whose text or borders become lower contrast
PASS/ACCEPT when:
  - Bold and increased-contrast settings are honored, directly or by the framework
  - Framework that adapts text weight and contrast to the system setting by default
  - Custom fonts that include a bold weight used for bold text
  - Custom fonts without bold, listed as an exception
Exceptions:
  - Custom fonts without bold
Full procedure and acceptance criteria: `qualityguard rules explain ACC-VIS-006`

## ACC-VIS-007 Zoom and reflow on web
medium | conditional | fix risk moderate | autofix none | requires: webUi
Intent: Allow zoom and reflow at 400 percent.
Checks:
  - Zoom browser
  - Check horizontal scroll
Mode: runtime. Look in: Viewport: meta name="viewport" with user-scalable=no or maximum-scale=1 in **/*.html, layout files, next/head, metadata in **/*.tsx | Layout: fixed widths in px on containers, min-width, overflow-x hidden, tables and wide blocks in **/*.css, **/*.tsx | Units: px font sizes and fixed heights on text containers in **/*.css
FAIL when:
  - The viewport meta tag disables zoom or limits it below 2x
  - At 320 CSS px width (400 percent zoom), content requires horizontal scrolling for normal reading
PASS/ACCEPT when:
  - Zoom is not blocked and content reflows to one column at 320 CSS px
  - Viewport meta without zoom restrictions and a responsive single-column layout
  - Maps, data tables and diagrams listed as an exception, when an alternative is provided
Runtime check: In a desktop browser, set the page to 400 percent zoom (or a 1280 px window to 320 CSS px). Open each main page and confirm no horizontal scrolling is needed for text and controls, and that pinch or browser zoom is not blocked.
Exceptions:
  - Maps and tables
Full procedure and acceptance criteria: `qualityguard rules explain ACC-VIS-007`

## ACC-VIS-008 Orientation is not locked without need
low | conditional | fix risk low | autofix conditional | requires: none
Intent: Allow users to use their preferred orientation.
Checks:
  - Check for orientation locks in manifests and configuration
  - Test rotating each screen
Mode: ai-assisted. Look in: Android: android:screenOrientation, android:resizeableActivity in AndroidManifest.xml, setRequestedOrientation in **/*.kt | iOS: UISupportedInterfaceOrientations in Info.plist, supportedInterfaceOrientations and orientation masks in **/*.swift | Flutter: SystemChrome.setPreferredOrientations in lib/**/*.dart | Web: screen.orientation.lock in **/*.ts, **/*.tsx
FAIL when:
  - An orientation lock applies to ordinary screens with no documented reason
  - The lock prevents a user from reading or using content in their preferred orientation
PASS/ACCEPT when:
  - Orientation is restricted only where essential and each lock has a documented reason
  - Orientation lock for camera, games or media playback with a documented reason
  - Portrait-only app with a documented product decision
  - Orientation that is open and the layout adapts (see UI-LAY-006 for layout)
Runtime check: Rotate the device on each screen that has a lock and confirm the lock is needed for that screen. Record any screen that could work in another orientation.
Exceptions:
  - Camera and games
Full procedure and acceptance criteria: `qualityguard rules explain ACC-VIS-008`

## ACC-VIS-009 Timeouts can be extended
medium | conditional | fix risk moderate | autofix none | requires: none
Intent: Allow users to adjust or extend time limits.
Checks:
  - Find timed flows
  - Check extension
Mode: ai-assisted. Look in: Timeouts: Timer, Timer.periodic, setTimeout, setInterval, countdown, session expiry, OTP or code expiry, auto-logout in **/*.dart, **/*.swift, **/*.kt, **/*.ts, **/*.tsx | Timed interactions: time-limited quizzes, carts or reservations, auto-advance, auto-submit in the same files | Session and token handling: session timeout or refresh logic (see auth rules for security boundaries)
FAIL when:
  - A user-facing time limit expires without a warning or extension, and the user loses entered data
  - An auto-submit or auto-advance fires before the user can finish, with no extension
PASS/ACCEPT when:
  - Time limits show a warning and let the user extend or disable them, or are a documented security requirement
  - Limit with a warning and an option to extend
  - Security-required session limits listed as an exception
  - Limits that the user can turn off
Exceptions:
  - Security-required limits
Full procedure and acceptance criteria: `qualityguard rules explain ACC-VIS-009`

## ACC-TXT-001 Fine print and disclosures meet minimum size and contrast
medium | conditional | fix risk low | autofix none | requires: none | confirm: The app shows essential disclosures, price notes or legal fine print
Intent: Make disclosures, footnotes and price notes readable, since users skip text they cannot read.
Checks:
  - Find text styles for footnotes, captions, price notes and legal lines
  - Check their font size against the smallest readable size (about 12 px, pt or sp for essential text)
  - Check the foreground and background contrast against 4.5 to 1 for normal text
Mode: ai-assisted. Look in: Flutter: TextStyle(fontSize: 9 to 11) with Colors.grey or withOpacity near price, legal or terms text in lib/**/*.dart | SwiftUI: .font(.caption2) with .foregroundStyle(.secondary) on disclosure text in **/*.swift | Compose: Text with fontSize below 12.sp and a light color near disclosures in **/*.kt | Web/CSS: font-size: 10px, color: #999 or opacity below 0.7 on legal or price notes in **/*.css
FAIL when:
  - Disclaimer, renewal or price footnote text is below about 11 px or sp, or uses a colour pair below 4.5 to 1, so essential information is hard to read
  - Fine print uses opacity below about 0.7 or a disabled colour for essential terms
PASS/ACCEPT when:
  - Essential disclosures meet the minimum size and the contrast ratio
  - Decorative caption with lower contrast that repeats no essential information
  - Disclosure at 12 px or more with 4.5 to 1 contrast
Runtime check: Measure the price note and legal line with a colour picker or contrast checker at default text size and confirm the ratio is at least 4.5 to 1 and the size meets the minimum.
Exceptions:
  - Decorative captions or photo credits that carry no essential information
Full procedure and acceptance criteria: `qualityguard rules explain ACC-TXT-001`

## ACC-TXT-002 Text over images and video stays readable
medium | conditional | fix risk low | autofix none | requires: none | confirm: The app places text over images, video or gradients
Intent: Keep titles, prices and labels placed over images, video or gradients readable on every frame.
Checks:
  - Find text overlaid on images, video or gradient backgrounds
  - Check for a scrim, gradient overlay, shadow or solid panel behind the text
  - Check contrast on the brightest part of the media
Mode: ai-assisted. Look in: Flutter: Stack with Image or network image and Positioned Text without DecoratedBox, gradient or ColoredBox in lib/**/*.dart | SwiftUI: ZStack with Image or VideoPlayer and Text without a material or gradient in **/*.swift | Compose: Box with painter or AsyncImage and Text without a scrim Surface in **/*.kt | Web: background-image with colored text and no overlay, video element with text overlay in **/*.css, **/*.tsx
FAIL when:
  - A title or price sits on an image, video or gradient with no scrim, shadow or solid background, and contrast falls below 4.5 to 1 over part of the image
  - Text overlaid on a background video becomes unreadable on bright frames
PASS/ACCEPT when:
  - Overlaid text stays readable across every part of the media it covers
  - Text on a gradient scrim with measured contrast
  - Text placed in a solid panel below the image
Runtime check: Open the screen with the brightest hero image or video. Confirm overlaid text remains readable across the whole area it covers.
Exceptions:
  - Large bold text at 3 to 1 minimum where the size qualifies
Full procedure and acceptance criteria: `qualityguard rules explain ACC-TXT-002`

## ACC-TXT-003 Fixed line height and letter spacing do not overlap wrapped text
medium | conditional | fix risk low | autofix none | requires: none | confirm: The app displays multi-line paragraphs or descriptions
Intent: Let multi-line text keep its spacing when users increase line spacing, letter spacing or text size.
Checks:
  - Find text styles with a fixed line height in px, sp or pt on multi-line text
  - Find fixed heights on paragraphs and !important letter-spacing or word-spacing overrides
  - Check whether the wrapped lines overlap or clip at larger settings
Mode: ai-assisted. Look in: Flutter: TextStyle(height: 1.0) or fixed height on multi-line Text in lib/**/*.dart | SwiftUI: fixed .lineSpacing or frame(height:) on multi-line Text in **/*.swift | Compose: TextStyle lineHeight = 16.sp (fixed) on multi-line Text in **/*.kt | Web/CSS: line-height in px on p or div, letter-spacing or word-spacing with !important in **/*.css
FAIL when:
  - A fixed line height in px causes lines of a paragraph to overlap when the user increases text size or line spacing
  - A fixed height on a multi-line paragraph clips lines when spacing settings grow
PASS/ACCEPT when:
  - Multi-line paragraphs remain readable with increased spacing and size
  - Line height expressed as a multiplier of 1.4 or more with flexible containers
  - Single-line text where line height is irrelevant to wrapping
Runtime check: Increase the text size and the line and letter spacing settings on each multi-line paragraph screen. Confirm no lines overlap or are cut.
Exceptions:
  - Single-line labels where line height does not affect wrapping
Full procedure and acceptance criteria: `qualityguard rules explain ACC-TXT-003`
