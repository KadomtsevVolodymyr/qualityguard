# ui-theming-localization: rule instructions

Generated from the rule registry. Do not edit by hand.

## UI-THM-001 Dark mode is complete when supported
medium | conditional | fix risk moderate | autofix none | requires: darkModeSupport
Intent: Avoid mixed light and dark surfaces and unreadable text.
Checks:
  - Switch theme and walk screens
  - Check hard-coded colors
Mode: runtime. Look in: Hard-coded colours: Color(0x, Colors.white, Colors.black, Color.fromRGBO in lib/**/*.dart; UIColor.white, Color.white, hex literals in **/*.swift; Color(0xFF in **/*.kt; #fff, #000, rgb( in **/*.css, **/*.tsx | Theme tokens: ThemeData, ColorScheme, Theme.of, Asset catalogue colours, MaterialTheme.colorScheme, CSS custom properties | Dark theme setup: darkTheme, ThemeMode.dark, UIUserInterfaceStyle, isSystemInDarkTheme, prefers-color-scheme
FAIL when:
  - A literal colour renders light text or a light surface on a dark background, or dark text on a dark surface, and makes text unreadable
  - A screen mixes light surfaces in a dark theme with no theme token
PASS/ACCEPT when:
  - Every screen reviewed is legible in both themes and uses theme tokens for surfaces and text
  - Colours taken from ColorScheme, theme tokens or CSS custom properties with a dark variant
  - Brand marks or media that are intentionally fixed in both themes
  - Apps without dark support, which the rule excludes
Runtime check: Switch the system to dark mode and walk through every main screen and dialog. Confirm text, icons and surfaces stay legible and no literal light colour remains on a dark surface. Record screen names and colours found.
Exceptions:
  - Apps without dark support
Full procedure and acceptance criteria: `qualityguard rules explain UI-THM-001`

## UI-THM-002 Theme follows system by default
informational | optional | fix risk low | autofix conditional | requires: darkModeSupport
Intent: Respect system appearance with a manual override.
Checks:
  - Check theme mode initial value
  - Check setting
Mode: ai-assisted. Look in: Flutter: ThemeMode.system, themeMode:, MaterialApp themeMode, shared preferences keys for theme in lib/**/*.dart | SwiftUI: preferredColorScheme, @AppStorage theme keys, UIUserInterfaceStyle in **/*.swift | Android: AppCompatDelegate.setDefaultNightMode, MODE_NIGHT_FOLLOW_SYSTEM, isSystemInDarkTheme in **/*.kt, **/*.java | Web: prefers-color-scheme, matchMedia, theme toggle state in **/*.ts, **/*.tsx
FAIL when:
  - The default theme is hard-coded to light or dark with no system follow
  - The manual override is not persisted and resets on restart
PASS/ACCEPT when:
  - Initial theme follows the system and the override is persisted
  - Default follows system and the user can override in settings
  - Brand-fixed appearance documented as an exception
Exceptions:
  - Brand-fixed appearance
Full procedure and acceptance criteria: `qualityguard rules explain UI-THM-002`

## UI-THM-003 Images and icons adapt to theme
low | conditional | fix risk moderate | autofix none | requires: darkModeSupport
Intent: Prevent invisible or glaring assets.
Checks:
  - Inspect assets on dark
  - Check tinting
Mode: runtime. Look in: Asset folders with dark variants: assets/**/dark/, *-dark.png, Assets.xcassets appearance variants, drawable-night in res/ | Icon and tint code: Image.asset color:, Icon color:, ImageIcon, tintColor, ImageView app:tint in **/*.dart, **/*.swift, **/*.kt, **/*.xml | Web: SVG fill colours, img with transparent PNG, filter: invert in **/*.css, **/*.svg
FAIL when:
  - A dark-stroke icon or transparent PNG is invisible on a dark background
  - A bright, unshaded illustration is glaring on dark with no variant
PASS/ACCEPT when:
  - Icons and illustrations stay visible in dark mode through variants or theme tinting
  - Dark asset variant or appearance-specific asset
  - Template-rendered single-colour icon tinted by the theme
  - Photos, which the rule excludes
Runtime check: With dark mode on, open each screen that uses icons, logos or illustrations and confirm each is visible with adequate contrast against its background.
Exceptions:
  - Photos
Full procedure and acceptance criteria: `qualityguard rules explain UI-THM-003`

## UI-THM-004 RTL layout mirroring
medium | conditional | fix risk moderate | autofix none | requires: none
Intent: Mirror layout direction for RTL languages.
Checks:
  - Switch to RTL locale
  - Check start and end usage
Mode: runtime. Look in: Locale setup: supportedLocales, Directionality, localeResolutionCallback in lib/**/*.dart | iOS: semanticContentAttribute, UIUserInterfaceLayoutDirection, Info.plist CFBundleLocalizations in **/*.swift, **/*.plist | Android: android:supportsRtl, layoutDirection, LayoutDirection in AndroidManifest.xml and **/*.kt | Web: dir attribute, html dir="rtl", CSS logical properties in **/*.html, **/*.css, **/*.tsx
FAIL when:
  - Under an RTL locale, the layout does not mirror, or a directional icon points the wrong way
  - Numbers, phone numbers, logos or media are mirrored incorrectly
PASS/ACCEPT when:
  - Under an RTL locale, layout and directional icons mirror, and numbers and media do not
  - Framework that mirrors layout automatically when the RTL locale is active, verified in code
  - Apps with no RTL locale listed as an exception
Runtime check: Switch the device or app locale to an RTL language (for example Arabic) and open each main screen. Confirm the layout mirrors, directional icons flip, and numbers, logos and media stay in their original orientation.
Exceptions:
  - Apps without RTL
Full procedure and acceptance criteria: `qualityguard rules explain UI-THM-004`

## UI-THM-005 Use start and end rather than left and right
low | conditional | fix risk low | autofix conditional | requires: none
Intent: Make paddings and alignment direction-aware.
Checks:
  - Search for left and right constants
  - Check directional APIs
Mode: ai-assisted. Look in: Flutter: EdgeInsets.only(left:, right:), EdgeInsetsDirectional, Positioned(left:, right:), Alignment.centerLeft, TextAlign.left in lib/**/*.dart | SwiftUI: .leading and .trailing vs .padding(.leading) and .frame(alignment: .left) in **/*.swift | Android: marginLeft, paddingRight, layout_marginLeft, Gravity.LEFT in **/*.xml and **/*.kt; Compose Modifier.padding(start) vs padding(left) | Web: padding-left, margin-right, left:, right:, text-align:left in **/*.css, style props in **/*.tsx
FAIL when:
  - Padding, margin or alignment is hard-coded to left or right for text or controls that should follow reading direction
  - A component is physically positioned on the left in a way that breaks under RTL
PASS/ACCEPT when:
  - Paddings and alignments use directional APIs, or the physical value is documented as intentional
  - start and end, EdgeInsetsDirectional, leading and trailing, or CSS logical properties
  - Intentionally physical positions listed as an exception
  - Framework-level mirroring that handles the physical value
Exceptions:
  - Intentionally physical positions
Full procedure and acceptance criteria: `qualityguard rules explain UI-THM-005`

## UI-THM-006 Strings are localizable and expansion-safe
medium | conditional | fix risk moderate | autofix none | requires: none
Intent: Avoid hard-coded text and fixed widths.
Checks:
  - Search for literals
  - Test long languages
Mode: ai-assisted. Look in: Literal text: Text('...') in lib/**/*.dart, Text("...") in **/*.swift and **/*.kt without stringResource or NSLocalizedString, JSX text nodes and placeholder="..." in **/*.tsx | Localization resources: .arb, Localizable.strings or .xcstrings, res/values/strings.xml, i18n JSON or PO files | Fixed widths: SizedBox(width:), frame(width:), fixed CSS width on text-bearing elements
FAIL when:
  - User-visible text is a literal string in code with no localization resource
  - A fixed-width text container clips or overlaps when the text is about 40 percent longer
PASS/ACCEPT when:
  - User-visible strings come from localization resources and text containers survive expansion
  - Text resolved from localization resources or keys at build or run time
  - Debug-only text and technical identifiers listed as an exception
  - Single-language apps listed as an exception
Exceptions:
  - Single-language apps
Full procedure and acceptance criteria: `qualityguard rules explain UI-THM-006`

## UI-THM-007 Dates, numbers and currency follow locale
medium | conditional | fix risk low | autofix conditional | requires: none
Intent: Format values by user locale.
Checks:
  - Find manual formatting
  - Check locale formatters
Mode: ai-assisted. Look in: Manual formatting: string concatenation or template strings with currency symbols, '/' or '-' date joins, toFixed, String.format with fixed patterns in **/*.dart, **/*.swift, **/*.kt, **/*.ts, **/*.tsx | Locale formatters: DateFormat with locale, NumberFormat, NumberFormat.currency, Date.toLocaleDateString, Intl.NumberFormat, NSNumberFormatter, DateFormatter, java.text, NumberFormat.getCurrencyInstance | Plurals: if (count == 1) or ternaries on counts, ICU plural or platform plurals resources
FAIL when:
  - Currency or date is rendered with a fixed pattern or a hard-coded symbol that ignores the user's locale
  - Counts are pluralized by a single if-else that is wrong for some languages
PASS/ACCEPT when:
  - User-visible dates, numbers and currency use locale-aware formatters and counts use plural rules
  - Locale-aware formatter receiving the user's active locale
  - Machine-readable values such as ISO dates in API payloads
  - Shared formatting helper that applies locale internally
Exceptions:
  - Fixed-format technical data
Full procedure and acceptance criteria: `qualityguard rules explain UI-THM-007`

## UI-THM-008 Theme switch does not lose state
low | recommendation | fix risk moderate | autofix none | requires: darkModeSupport
Intent: Changing appearance mid-flow keeps user state.
Checks:
  - Toggle theme while editing
  - Check state
Mode: runtime. Look in: Theme switch: ThemeMode changes, setState or provider updates on theme, UIUserInterfaceStyle changes, AppCompatDelegate.setDefaultNightMode, recreate() calls in **/*.dart, **/*.swift, **/*.kt | State holders: TextEditingController, form state, scroll controllers, ViewModel or store disposed on theme change | Web: theme toggle that re-mounts the form or reloads the page
FAIL when:
  - Changing the theme while a form is partly filled clears the typed values
  - Changing the theme resets the scroll position or the open screen
PASS/ACCEPT when:
  - Typed data and scroll position survive a theme change and the new theme applies
  - Theme change that updates the theme in place without recreating state holders
  - Cold restart required by design, documented as an exception
Runtime check: On a screen with partly typed text and a scrolled list, toggle the theme (in app settings or system dark mode). Confirm the typed text, cursor position and scroll position remain.
Exceptions:
  - Cold restart required by design
Full procedure and acceptance criteria: `qualityguard rules explain UI-THM-008`

## UI-THM-009 Platform status bar adapts to theme
low | conditional | fix risk low | autofix conditional | requires: mobileApp
Intent: Match status bar icons to background.
Checks:
  - Check system bar styles
  - Test themes
Mode: ai-assisted. Look in: Flutter: SystemUiOverlayStyle, AnnotatedRegion<SystemUiOverlayStyle>, statusBarBrightness in lib/**/*.dart | iOS: UIStatusBarStyle, preferredStatusBarStyle, UIViewControllerBasedStatusBarAppearance in Info.plist and **/*.swift | Android: WindowInsetsControllerCompat isAppearanceLightStatusBars, statusBarColor, enableEdgeToEdge in **/*.kt, themes.xml, styles.xml
FAIL when:
  - Dark status bar icons appear on a dark background (or light icons on a light background)
  - The status bar style is fixed and does not change when the theme changes
PASS/ACCEPT when:
  - Status bar icons contrast with the background and update when the theme changes
  - Status bar style derived from the active theme and updated on change
  - Scaffold or AppBar that sets the overlay style automatically
  - Full-bleed media screens listed as an exception
Exceptions:
  - Full-bleed media
Full procedure and acceptance criteria: `qualityguard rules explain UI-THM-009`

## UX-TXT-012 Translated labels stay distinct when truncated
medium | conditional | fix risk moderate | autofix none | requires: localization | confirm: The app ships translations longer than the source language
Intent: Keep translated tab, segment, menu and chip labels whole so related options stay distinguishable in longer languages.
Checks:
  - Find tabs, segmented controls, navigation bar items, menu items and chips with fixed widths or line limits
  - Check their labels in the longest supported translation
  - Check whether two options can end up with the same visible truncated text
Mode: ai-assisted. Look in: Flutter: TabBar with isScrollable false and Text maxLines, NavigationBar labels, SegmentedButton labels in lib/**/*.dart | SwiftUI: Picker with .segmented style, TabView labels with lineLimit in **/*.swift | Compose: TabRow or NavigationBar Text with maxLines in **/*.kt | Web: nav link, tab or segmented control with fixed width and text-overflow in **/*.css, **/*.tsx
FAIL when:
  - A tab, segmented control, menu item or chip label truncates in a longer language so two options read the same
  - A translated navigation label is cut to an ambiguous stem next to another option with the same stem
PASS/ACCEPT when:
  - Every option label is whole or wraps, and no two options look the same
  - Tabs that scroll horizontally with each label whole
  - Labels that wrap onto two lines within the control
Runtime check: Switch to the longest supported locale and open each screen with tabs, segmented controls and nav bars. Confirm each label reads in full or wraps, and no two items show the same truncated text.
Exceptions:
  - Icon-only items where the label is shown in a tooltip or semantics label
Full procedure and acceptance criteria: `qualityguard rules explain UX-TXT-012`
