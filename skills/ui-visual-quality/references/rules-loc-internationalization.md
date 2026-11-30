# loc-internationalization: rule instructions

Generated from the rule registry. Do not edit by hand.

## LOC-INT-002 Plurals use plural rules
medium | recommendation | fix risk low | autofix none | requires: none
Intent: Avoid grammatically wrong counts.
Checks:
  - Check counts use ICU or platform plural resources, not if-else on one.
Mode: ai-assisted. Look in: Count-based text: if (count == 1), ternary on count, n == 1 ? in **/*.dart, **/*.swift, **/*.kt, **/*.ts, **/*.tsx | Plural resources: <plurals> in res/values*/strings.xml, stringsdict, .xcstrings plural variations, ICU MessageFormat plural forms, Intl.PluralRules | Helper functions: pluralize(, plural(, pluralForm( in shared utilities
FAIL when:
  - A user-visible count uses a hard-coded if-else between one and other only, which gives wrong text in languages with more plural categories
  - Plural text is built by appending an 's' to a noun
PASS/ACCEPT when:
  - Counts use plural resources, ICU plural rules or the platform plural API
  - Plural resource with zero, one, two, few, many and other forms as the locale requires
  - ICU MessageFormat plural or Intl.PluralRules
  - Counts that are never rendered to users (internal logic)
Exceptions:
  - Languages with no plural.
Full procedure and acceptance criteria: `qualityguard rules explain LOC-INT-002`

## LOC-INT-004 Strings avoid concatenation
medium | recommendation | fix risk low | autofix none | requires: none
Intent: Allow word order changes.
Checks:
  - Check sentences use placeholders instead of joined fragments.
Mode: ai-assisted. Look in: Concatenated sentences: '+' joining localized strings, template strings with several translated fragments, string interpolation of two translated phrases in **/*.dart, **/*.swift, **/*.kt, **/*.ts, **/*.tsx | Placeholder support: NSLocalizedString with format arguments, getString(R.string.x, arg), stringResource(id, args), ARB placeholders, t('key', { name }) calls | Text composition: Text(a) + Text(b), Row of Text widgets that form one sentence
FAIL when:
  - A sentence is assembled from fragments in code, so translators cannot change the word order
  - A translated fragment is combined with a literal English connector such as 'of' or 'and'
PASS/ACCEPT when:
  - Sentences that include values are single localized strings with placeholders
  - Single localized sentence with named or positional placeholders
  - Combined display of a value and a unit through a locale formatter
  - Single-word labels listed as an exception
Exceptions:
  - Single labels.
Full procedure and acceptance criteria: `qualityguard rules explain LOC-INT-004`

## LOC-INT-007 Fallback locale defined
medium | recommendation | fix risk low | autofix none | requires: none
Intent: Avoid empty strings.
Checks:
  - Check missing translations fall back to a default language.
Mode: ai-assisted. Look in: Flutter: supportedLocales, localizationsDelegates, fallback to first locale in lib/**/*.dart, l10n.yaml with template-arb-file | iOS: developmentRegion, Base.lproj, Localizable.xcstrings source language, Info.plist CFBundleDevelopmentRegion | Android: values/strings.xml default resources vs values-xx variants, resConfigs, localeFilters in build.gradle | Web: fallbackLng, defaultLocale, i18next config, next-intl defaultLocale in **/*.ts, **/*.json
FAIL when:
  - No default language resource exists, so a missing translation shows an empty or raw key
  - The fallback language is not set and an unsupported locale shows blank text
PASS/ACCEPT when:
  - A default language resource exists and missing keys fall back to it
  - Default resource set (values/strings.xml, Base.lproj, template ARB, fallbackLng) that the framework falls back to
  - Single-language app listed as an exception
Exceptions:
  - Single language apps.
Full procedure and acceptance criteria: `qualityguard rules explain LOC-INT-007`

## LOC-INT-008 Locale change applied at runtime or restart
low | recommendation | fix risk trivial | autofix none | requires: none
Intent: Honor language settings.
Checks:
  - Check system locale changes update UI or are handled.
Mode: runtime. Look in: Flutter: Localizations, PlatformDispatcher.onLocaleChanged, didChangeLocales in lib/**/*.dart | iOS: NSLocale.currentLocaleDidChangeNotification, Bundle language cache, locale-dependent view state in **/*.swift | Android: ACTION_LOCALE_CHANGED, LocaleList, configuration change handling in AndroidManifest.xml and **/*.kt
FAIL when:
  - After a locale change, UI text stays in the old language until a full cold start, with no restart message
  - Strings cached at launch keep the previous language after the device language is changed
PASS/ACCEPT when:
  - UI matches the selected language after a locale change, by live update or a standard restart
  - Framework that rebuilds UI on locale change automatically
  - App that restarts on locale change, with the platform's standard behavior
  - Single-language apps listed as an exception
Runtime check: With the app open, change the device or app language to another supported language. Confirm the UI either updates in place or follows the documented restart behavior, and that no text remains in the previous language.
Exceptions:
  - Single language apps.
Full procedure and acceptance criteria: `qualityguard rules explain LOC-INT-008`

## LOC-INT-009 Permission strings and labels localized
low | recommendation | fix risk trivial | autofix none | requires: none
Intent: Complete localized experience.
Checks:
  - Check iOS usage descriptions and Android labels are localized.
Mode: ai-assisted. Look in: iOS: NSCameraUsageDescription, NSLocationWhenInUseUsageDescription, NSUserTrackingUsageDescription in Info.plist; InfoPlist.strings and InfoPlist.xcstrings localized variants | Android: permission rationale strings in res/values*/strings.xml, android:label in AndroidManifest.xml, permission request dialogs in **/*.kt | Flutter: InfoPlist localization in ios/Runner/*.lproj, permission rationale strings in lib/**/*.dart
FAIL when:
  - An iOS permission prompt text exists only in English for an app that supports other languages
  - Android permission rationale is hard-coded in one language
PASS/ACCEPT when:
  - Permission prompts and rationale text are localized for each supported language
  - Localized InfoPlist.strings or InfoPlist.xcstrings for each supported language
  - Permission rationale in localized app resources
  - Single-market apps listed as an exception
Exceptions:
  - Single market apps.
Full procedure and acceptance criteria: `qualityguard rules explain LOC-INT-009`

## LOC-INT-010 Localized text not baked into images
low | recommendation | fix risk trivial | autofix none | requires: none
Intent: Ease translation.
Checks:
  - Check text is not embedded in raster assets.
Mode: ai-assisted. Look in: Image assets: assets/**/*.png, *.jpg, *.webp, Assets.xcassets imagesets, res/drawable* used as banners or buttons with text in the image | Image references: Image.asset, Image(named:), ImageView, drawable resources with text-like names (banner, cta, promo, title, label) in code | Asset naming: language suffixes or per-language image folders
FAIL when:
  - A user-visible call-to-action or heading is part of a raster image, so it cannot be translated without a new asset
  - A language-specific image variant exists only to carry translated words
PASS/ACCEPT when:
  - User-visible text is rendered by the app or is limited to exempt brand marks
  - Text rendered by the app over a text-free background image
  - Logos and brand marks listed as an exception
  - Per-language assets where the text is part of a documented brand asset
Exceptions:
  - Logos.
Full procedure and acceptance criteria: `qualityguard rules explain LOC-INT-010`

## LOC-INT-011 Locale-aware sorting and case
low | recommendation | fix risk trivial | autofix none | requires: none
Intent: Avoid wrong ordering.
Checks:
  - Check sorting and case conversion pass the locale.
Mode: ai-assisted. Look in: Case conversion: toLowerCase(), toUpperCase(), toLocaleLowerCase(), lowercased(), uppercased(), toLowerCase in **/*.dart, **/*.swift, **/*.kt, **/*.ts, **/*.tsx | Sorting: sort(, sorted(, compareTo, sortedBy, localeCompare, Intl.Collator, String.compare, Comparator in the same files | Locale-aware APIs: toLocaleLowerCase(locale), Collator.getInstance(locale), Intl.Collator(locale)
FAIL when:
  - A user-visible list of localized names is sorted with a plain code-point comparison, which puts accented or non-ASCII names in the wrong place
  - Case conversion of user-visible text ignores the locale in a language where it changes the result
PASS/ACCEPT when:
  - User-visible sorting and case conversion use locale-aware comparators or pass the locale
  - Locale-aware comparator (localeCompare, Collator with locale, Intl.Collator)
  - Case conversion with an explicit locale where the language needs it
  - Sorting of identifiers, codes or keys listed as an exception
Exceptions:
  - Identifier sorting.
Full procedure and acceptance criteria: `qualityguard rules explain LOC-INT-011`

## UX-TXT-008 Dates, times and quantities do not break mid-value
medium | conditional | fix risk low | autofix none | requires: none | confirm: The app shows dates, times or counts in narrow layouts such as table columns or chips
Intent: Keep dates, times and counts intact so they are never misread.
Checks:
  - Find widgets that render formatted dates, times or quantities inside narrow or fixed-width slots
  - Check whether the formatted value can wrap or be cut inside the value
  - Check whether a shortened date keeps the year and the day so it cannot be confused with another date
Mode: ai-assisted. Look in: Flutter: DateFormat or NumberFormat output in Text inside SizedBox(width:), Chip or table cells in lib/**/*.dart | SwiftUI: Text(date, style:) or formatted strings with lineLimit or fixed frame in **/*.swift | Compose: DateTimeFormatter or NumberFormat output in Text with maxLines in **/*.kt | Web: toLocaleDateString, Intl.DateTimeFormat or Intl.NumberFormat output in span or td with fixed width or text-overflow in **/*.tsx, **/*.css
FAIL when:
  - A date, time or quantity wraps or is cut inside its value so the displayed text is wrong or incomplete
  - A narrow date column breaks the date between day and month so it reads as another date
PASS/ACCEPT when:
  - Dates, times and quantities render as complete values in every tested locale and width
  - Date formatted with non-breaking spaces in a column wide enough for the longest locale
  - Abbreviated date with the full date and time available on the detail view
Runtime check: Open a table or list of dated records at the smallest supported width in the longest date locale. Confirm each date and quantity reads as one complete value.
Exceptions:
  - Relative dates such as Today or 2 hours ago where the absolute date is shown on detail
Full procedure and acceptance criteria: `qualityguard rules explain UX-TXT-008`

## CNS-PRC-001 Same monetary amount matches across screens
high | conditional | fix risk low | autofix none | requires: none | confirm: App displays monetary amounts such as prices, totals, taxes or fees to users
Intent: One order total shown with different values or rounding on cart, checkout and history creates a billing trust problem.
Checks:
  - Identify each screen that renders the same monetary concept: item price, subtotal, tax, fee, total
  - Trace each displayed value to its source: client computation, server value or store price
  - Check the same concept uses the same tax and fee inclusion, currency code and rounding on every screen
Mode: ai-assisted. Look in: "**/*.{dart,ts,tsx,js,jsx,swift,kt,vue}" | Identifiers: price, total, subtotal, tax, fee, amount, NumberFormat, Intl.NumberFormat, formatCurrency, toStringAsFixed, NumberFormatter
FAIL when:
  - Cart shows a tax-inclusive total while checkout shows a tax-exclusive total for the same basket
  - Receipt rounds each line item while the order total is rounded once, so the displayed totals differ by one currency unit
PASS/ACCEPT when:
  - Every screen derives the amount from one source and one formatter, or labels the difference
  - Single server-computed total displayed everywhere
  - Discount shown with strike-through list price and an explicit label
Exceptions:
  - Screens that intentionally show a list price beside a discounted price with explicit labels
Full procedure and acceptance criteria: `qualityguard rules explain CNS-PRC-001`

## CNS-DTE-001 Same timestamp shows the same day and time on every screen
medium | conditional | fix risk low | autofix none | requires: none | confirm: App shows dates or times that originate from stored timestamps or date-only values
Intent: A date formatted in one timezone on one screen and in another on a different screen shifts the day or hour users see for the same event.
Checks:
  - Find where timestamps and date-only values are formatted: DateFormat, Intl.DateTimeFormat, DateFormatter, DateTimeFormatter, dayjs, moment
  - For each event shown on several screens, check every screen uses the same timezone basis: device local, event timezone or UTC
  - Check date-only values such as due dates or birthdays are not converted through UTC before display
Mode: ai-assisted. Look in: "**/*.{dart,ts,tsx,js,jsx,swift,kt,vue}" | Identifiers: DateFormat, toIso8601String, toUtc, Intl.DateTimeFormat, timeZone:, DateFormatter, timeZone, DateTimeFormatter.ofPattern, dayjs.utc, moment.utc
FAIL when:
  - Event list shows 23:30 on the 3rd while the detail screen shows 00:30 on the 4th because one path formats in UTC
  - A date-only due date is parsed as UTC midnight, so it displays the previous day for users in timezones west of UTC
PASS/ACCEPT when:
  - Each timestamp shows one day and time across screens, or the timezone basis is labelled
  - Shared formatter with a single timezone policy
  - Event timezone shown explicitly next to the time
Exceptions:
  - Screens that deliberately show the event in its own timezone with a visible label
Full procedure and acceptance criteria: `qualityguard rules explain CNS-DTE-001`

## CNS-UNT-001 Same measurement uses the same units and labels on every screen
medium | conditional | fix risk low | autofix none | requires: none | confirm: App displays or accepts measured quantities such as weight, distance, volume or size
Intent: A quantity shown in kilograms on one screen and pounds on another, or shown with no unit, leads users to enter or read the wrong value.
Checks:
  - Find measurement displays and inputs for the same field: weight, distance, volume, temperature, dimensions, storage size
  - Check each screen takes the unit system from the same user preference source
  - Check every numeric measurement shows its unit label
Mode: ai-assisted. Look in: "**/*.{dart,ts,tsx,js,jsx,swift,kt,vue}" | Identifiers: weight, distance, height, volume, unit, kg, lb, km, mi, metric, imperial, useMetric
FAIL when:
  - Weight entered in kg on the form is shown in lb on the profile with no unit label
  - Unit preference is switched in settings, but one chart keeps metric values
PASS/ACCEPT when:
  - Each quantity uses one unit source and carries a visible unit label on every screen
  - Unit preference applied through one formatter
  - Converted value shown with an explicit label such as 'approx. 70 kg'
Exceptions:
  - Screens that intentionally show a converted value with its own explicit unit label
Full procedure and acceptance criteria: `qualityguard rules explain CNS-UNT-001`
