# google-play-payments-and-ads: rule instructions

Generated from the rule registry. Do not edit by hand.

## GPL-PAY-001 Digital in-app features use Google Play billing
critical | mandatory | fix risk high | autofix none | requires: mobileApp | confirm: App sells in-app features, content, subscriptions or virtual currency
Intent: Payments policy Section 2 requires Play billing for in-app features, content and services including virtual currency and subscriptions unless an exception applies.
Checks:
  - Find digital purchase flows and payment SDKs.
  - Exception eligibility (Section 3, 8, 9) is manual.
Mode: ai-assisted. Look in: billing SDKs: com.android.billingclient, BillingClient, in_app_purchase, purchases_flutter, RevenueCat, StoreKit | other payment SDKs: Stripe, PaymentSheet, Braintree, Adyen, PayPal, PaymentIntent | purchase UI: paywall, premium, unlock, coins, gems, subscribe, buy
FAIL when:
  - Digital feature bought through a non-Play payment provider with no exception
  - Subscription or virtual currency sold without Play Billing
PASS/ACCEPT when:
  - Digital purchases use Play Billing, or a documented exception covers each non-Play flow
  - Payments for physical goods or services
  - Peer-to-peer payments, donations and other exceptions listed in the source
Human evidence needed: Exception eligibility (Sections 3, 8 and 9 of the payments policy) is decided by a human. Record the exception claimed for each non-Play flow and the evidence for it.
Exceptions:
  - Physical goods and services, peer-to-peer payments, donations and listed exceptions.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-PAY-001`

## GPL-PAY-002 Paid app downloads use Google Play billing
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App is a paid download
Intent: Section 1 requires Play billing for charging for app downloads.
Checks:
  - Confirm pricing is set in Play Console rather than outside.
Mode: manual. Look in: no source discovery; the price is set in Play Console | first-launch paywall or purchase screens that charge for the app itself
FAIL when:
  - Paid download charged outside Play
  - Price shown in app differs from the Play Console price
PASS/ACCEPT when:
  - Download priced in Play Console and no separate charge
  - Free app with no charge for the download
Human evidence needed: Play Console: app pricing (Monetize or pricing setting for the app; verify menu path). Supply a screenshot of the price setting and whether the app is free or paid.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-PAY-002`

## GPL-PAY-003 No steering to other payment methods
high | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App sells digital goods or subscriptions
Intent: Section 4 forbids directing users to other payment methods in listings, in-app promotions, webviews, buttons, ads or sign-up flows, except allowed programs.
Checks:
  - Search for links, buttons and copy referring to web checkout.
Mode: ai-assisted. Look in: url_launcher, launchUrl, Intent.ACTION_VIEW, openURL, UIApplication.shared.open | buttons or copy that mention web checkout, pay on website, cheaper elsewhere, buy on web | webview pages with payment links
FAIL when:
  - Button or copy sends users to web checkout for digital content
  - Copy compares prices with another payment method
PASS/ACCEPT when:
  - No steering, or steering is covered by a permitted program
  - Link to terms of service or privacy policy (source false-positive indicator)
  - Non-digital goods and services
Human evidence needed: Whether a permitted program applies is decided by the developer against its enrollment in Play Console and the policy text.
Exceptions:
  - Eligible-region external offers programs; non-digital goods.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-PAY-003`

## GPL-PAY-004 Virtual currency limited to the purchasing app
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App sells virtual currency
Intent: Section 5 states in-app virtual currency may only be used inside the app or game where bought.
Checks:
  - Check wallet interoperability and exports.
Mode: ai-assisted. Look in: virtual currency: coins, gems, credits, balance, wallet, currency | transfer, export, gift, share-balance or redeem endpoints and UI | backend routes that move currency between accounts or apps
FAIL when:
  - Currency can be transferred or redeemed outside the app
  - Export or share feature moves virtual currency to another app
PASS/ACCEPT when:
  - Currency is usable only inside the purchasing app
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-PAY-004`

## GPL-PAY-005 Pricing and subscription terms clearly disclosed and match Play
high | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App sells digital goods or subscriptions with displayed prices
Intent: Section 6 requires clear terms and pricing, in-app prices matching the Play billing interface, and listing disclosure of paid features.
Checks:
  - Check hardcoded prices against product details from Play and paywall copy.
Mode: ai-assisted. Look in: hardcoded price strings and currency symbols in paywall UI and strings.xml | ProductDetails, formattedPrice, priceAmountMicros, skuDetails, priceString | subscription terms: billing period, trial, renews, cancel
FAIL when:
  - Displayed price differs from the Play product details
  - Subscription terms missing from the paywall
PASS/ACCEPT when:
  - Prices come from Play product details and terms are shown on the paywall
  - Marketing copy that contains no prices
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-PAY-005`

## GPL-PAY-006 Randomized item odds disclosed before and near purchase
high | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App sells randomized items such as loot boxes or gacha
Intent: Section 7 requires odds disclosure before and close to the time of purchase.
Checks:
  - Locate loot-box purchase screens and odds.
Mode: ai-assisted. Look in: loot, lootbox, gacha, random, chance, probability, odds, drop rate, rarity, weighted | random selection code: Random(), random.choice, weighted random helpers | purchase screens for random items
FAIL when:
  - Random item purchase with no odds shown before or near the purchase action
PASS/ACCEPT when:
  - Odds shown before purchase and near the purchase action
  - Purchase of items with fixed contents
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-PAY-006`

## GPL-PAY-007 Alternative billing and external offers used only in eligible regions
high | conditional | fix risk moderate | autofix none | requires: mobileApp | confirm: App uses alternative billing or external offers
Intent: Sections 8 and 9 allow alternative billing and external offers only in eligible countries after enrolling; eligible countries are listed in the Play Console Help article on user choice billing.
Checks:
  - Check region gating in code.
  - Enrollment is Play Console state and is manual; the eligible country list is in Play Console Help (answer/13821247) and changes over time.
Mode: ai-assisted. Look in: alternative billing and user choice billing APIs | external offer or external payment code paths | country, region and locale checks: Locale.getDefault, getCountry, countryCode, storefront
FAIL when:
  - Alternative billing or external offer is active without a region gate
  - No enrollment evidence for the program in use
PASS/ACCEPT when:
  - Features are gated to eligible regions and enrollment is documented
  - App not using either program, to which this rule does not apply
Human evidence needed: Play Console: enrollment status for the alternative billing and external offers programs and the eligible-country list shown there. The eligible country list was not read for this rule; use the current Play Console and Google help page.
Exceptions:
  - Apps not using programs.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-PAY-007`

## GPL-ADS-001 Ads do not block use or imitate controls
high | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App displays ads from an SDK or house ads
Intent: Apps cannot require clicking an ad or submitting information for advertising before use, or use false dismiss buttons or ads over functional taps.
Checks:
  - Review ad placements and dismiss behavior.
Mode: ai-assisted. Look in: ad SDK setup: GADMobileAds, MobileAds, AppLovin, IronSource, Unity Ads, AdView, BannerAd, InterstitialAd | layouts with ad containers | dismiss or close controls and click listeners | overlay or dialog windows
FAIL when:
  - Ad must be clicked or submitted before use
  - Ad overlays functional controls
  - Dismiss control is fake or absent
PASS/ACCEPT when:
  - Ads are dismissible and do not cover functional controls
  - Opt-in rewarded ads that the user chose to watch
  - Ad containers that do not overlap any functional control
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-ADS-001`

## GPL-ADS-002 Full-screen interstitials not unexpected and closeable within 15 seconds
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App shows full-screen interstitial ads
Intent: Unexpected interstitials, ads at level start or before the splash are not allowed; interstitials must be closeable within 15 seconds unless exempt.
Checks:
  - Inspect trigger points and timers.
Mode: ai-assisted. Look in: InterstitialAd, showInterstitial, GADInterstitial, FullScreenContentCallback | call sites in onCreate, splash, level start, screen transitions | close button timers
FAIL when:
  - Interstitial shows at launch, on splash or at level start
  - Close control is not available within 15 seconds for a non-exempt interstitial
PASS/ACCEPT when:
  - Interstitials show only at natural breaks and close within 15 seconds
  - User-opted rewarded ads
  - Video with integrated ads
  - Banner ads
Exceptions:
  - User-opted rewarded ads, video with integrated ads and banners.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-ADS-002`

## GPL-ADS-003 Ads shown only in the serving app and not on lock screen or exit flows
high | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App shows ads at all
Intent: Ads must not display outside the app, impersonate system UI, be triggered by home or exit flows or monetize the lock screen.
Checks:
  - Find overlay windows, system alert use and lockscreen activities.
Mode: ai-assisted. Look in: SYSTEM_ALERT_WINDOW, TYPE_APPLICATION_OVERLAY, TYPE_SYSTEM_ALERT | lockscreen, Keyguard, KeyguardManager, lock_screen | onStop, onDestroy, onBackPressed and exit dialogs with ad calls | notification and home-screen code that shows ads
FAIL when:
  - Ad shown in an overlay, lock screen, notification or on home or exit
  - Ad impersonates a system dialog
PASS/ACCEPT when:
  - All ads render inside the app's own screens
  - App whose exclusive purpose is a lock screen (source exception)
Exceptions:
  - Apps whose exclusive purpose is a lockscreen.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-ADS-003`

## GPL-ADS-004 Advertising ID honors opt-out and is not linked to persistent IDs
high | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App reads the advertising ID
Intent: AAID is for advertising and analytics only, must respect personalization opt-out on each access and not be joined with persistent identifiers.
Checks:
  - Find AAID reads and opt-out handling.
Mode: ai-assisted. Look in: AdvertisingIdClient, getAdvertisingIdInfo, isLimitAdTrackingEnabled | com.google.android.gms.permission.AD_ID in manifest | ANDROID_ID, Build.SERIAL, IMEI and user IDs stored next to the advertising ID
FAIL when:
  - Advertising ID used without an opt-out check
  - Advertising ID joined with a persistent identifier or account ID
PASS/ACCEPT when:
  - Opt-out checked at each use and no join with persistent identifiers
  - SDK that reads the advertising ID and honors opt-out itself, with the SDK version recorded
  - Contextual ads, frequency capping, conversion tracking and fraud detection (source exceptions)
Exceptions:
  - Contextual ads, frequency capping, conversion tracking, fraud detection.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-ADS-004`

## GPL-ADS-005 Ads suit the app content rating
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App shows ads from third-party ad networks
Intent: Ads and promoted offers are part of the app and must match its content rating.
Checks:
  - Review ad network category settings and rating.
Mode: ai-assisted. Look in: setMaxAdContentRating, MaxAdContentRating, RequestConfiguration | tagForChildDirectedTreatment, content filter settings in ad SDK init | ad network configuration files
FAIL when:
  - Ad filter allows content above the app's rating
  - No content filter configured while the app is rated for a restricted audience
PASS/ACCEPT when:
  - Filter settings are consistent with the app's content rating
  - Ad filter setting at or below the app's content rating
Human evidence needed: Play Console: the content rating assigned to the app (App content, Content rating; verify menu path). Ad network content category settings are in each network's own console, not the repository; the developer supplies a screenshot of those settings.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-ADS-005`

## GPL-ADS-006 Contains ads declaration is accurate
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App contains ads including SDK-served and house ads
Intent: Developers must declare whether the app contains ads, including from SDKs and house ads.
Checks:
  - Compare declaration with ad SDK presence.
Mode: ai-assisted. Look in: ad SDK dependencies in build.gradle, pubspec.yaml, Podfile | ad view classes and banner or interstitial usage | in-app promotion or house-ad views
FAIL when:
  - App displays ads and the declaration says no
  - Ad SDK is present in a shipped build and the declaration says no
PASS/ACCEPT when:
  - Declaration matches the presence of ads in shipped builds
  - Cross-promotion in a More Apps section (source exception, as stated in the rule)
Human evidence needed: Play Console: the Contains ads answer as saved (App content section; verify menu path). Supply the saved answer and the date it was last saved.
Exceptions:
  - Cross-promotion in a More Apps section answers No.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-ADS-006`
