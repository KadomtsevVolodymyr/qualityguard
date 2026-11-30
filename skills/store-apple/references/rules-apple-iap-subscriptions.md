# apple-iap-subscriptions: rule instructions

Generated from the rule registry. Do not edit by hand.

## APL-IAP-001 Digital features unlocked through in-app purchase
critical | mandatory | fix risk moderate | autofix none | requires: mobileApp, purchases
Intent: Guideline 3.1.1 requires in-app purchase to unlock features or functionality within the app.
Checks:
  - Find every feature gated by a premium or entitlement flag and trace the flag back to its source.
  - Confirm the source of the grant is an in-app purchase or subscription verified through StoreKit or an IAP provider.
Mode: ai-assisted. Look in: **/*.swift | **/*.dart | **/*.kt | **/*.ts | **/*.tsx | pubspec.yaml | package.json | **/*entitlement* | **/*premium* | **/*paywall*
FAIL when:
  - A digital feature unlocked by a web payment or a manually entered key.
  - A gate hard-coded to true for paying users without a verified source.
PASS/ACCEPT when:
  - Every digital unlock traces to a verified IAP or subscription source.
  - Entitlement derived from StoreKit or an IAP SDK's verified customer info.
  - Physical goods or services that are not digital features.
Runtime check: On a clean install with a sandbox account that has no purchase, confirm premium features stay locked, then buy in the sandbox and confirm they unlock.
Exceptions:
  - 3.1.3 exceptions: reader apps, enterprise, person-to-person, physical goods and others.
Full procedure and acceptance criteria: `qualityguard rules explain APL-IAP-001`

## APL-IAP-002 No license keys, QR codes or crypto to unlock content
high | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: 3.1.1 bars license keys, AR markers, QR codes, cryptocurrencies and wallets as unlock mechanisms.
Checks:
  - Search entitlement code for key redemption, QR-scan unlock and crypto-payment unlock.
Mode: ai-assisted. Look in: **/*.swift | **/*.dart | **/*.kt | **/*.ts | **/*licen* | **/*redeem* | **/*promo* | **/*qr*
FAIL when:
  - In-app license key or QR code that unlocks digital features.
  - Crypto or token based unlock path.
PASS/ACCEPT when:
  - No non-IAP unlock path is found.
  - Promo code redemption handled by the App Store (offer codes) rather than the app.
  - QR code used for pairing a physical device.
Exceptions:
  - Keys that only associate an existing IAP or enterprise entitlement with an account.
Full procedure and acceptance criteria: `qualityguard rules explain APL-IAP-002`

## APL-IAP-003 Restore purchases mechanism present
high | mandatory | fix risk moderate | autofix none | requires: mobileApp, purchases
Intent: 3.1.1 requires a restore mechanism for purchases.
Checks:
  - Find a restore control and confirm it calls the StoreKit restore or sync API.
Mode: ai-assisted. Look in: **/*.swift | **/*.dart | **/*.kt | **/*.tsx | **/*paywall* | **/*purchase* | **/*subscription* | pubspec.yaml
FAIL when:
  - Apps with IAP or subscriptions and no restore path anywhere in the UI or code.
PASS/ACCEPT when:
  - A reachable restore path that refreshes entitlements.
  - Restore implemented by a paywall SDK's built-in restore button.
  - Restore performed automatically on launch via transaction updates, with a visible way to re-sync.
Runtime check: Install on a device with a sandbox account that owns a purchase, reinstall, then use the restore path and confirm the entitlement returns.
Exceptions:
  - Apps with only consumables per Apple guidance.
Full procedure and acceptance criteria: `qualityguard rules explain APL-IAP-003`

## APL-IAP-004 Loot box odds disclosed before purchase
high | mandatory | fix risk moderate | autofix none | requires: mobileApp, purchases
Intent: 3.1.1 requires disclosure of odds before purchase for loot boxes.
Checks:
  - Find randomized-reward purchase screens and confirm odds are presented before the purchase.
Mode: ai-assisted. Look in: **/*.swift | **/*.dart | **/*.kt | **/*.ts | **/*loot* | **/*gacha* | **/*random* | **/*shop*
FAIL when:
  - Randomized paid items with no odds shown before purchase.
  - Displayed odds that are hard-coded and differ from the randomizer config.
PASS/ACCEPT when:
  - Odds disclosed on the pre-purchase screen and sourced from the randomizer config.
  - Odds shown in a screen reached before the purchase button, sourced from the same config as the randomizer.
Human evidence needed: Confirm in a sandbox build, by hand, that the odds text is visible before the purchase confirmation. Automation of App Store Connect is not allowed.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-IAP-004`

## APL-IAP-005 Purchased credits do not expire
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp, purchases
Intent: 3.1.1 states purchased credits may not expire.
Checks:
  - Check wallet logic for expiry, decay or time-boxed balances.
Mode: ai-assisted. Look in: **/*.swift | **/*.dart | **/*.kt | **/*.ts | **/*credit* | **/*coin* | **/*currency* | **/*gem* | **/*balance*
FAIL when:
  - Purchased currency has an expiry timestamp or is deleted after a period.
PASS/ACCEPT when:
  - No expiry applied to purchased currency balance.
  - Earned or free currency that expires while purchased currency does not.
Human evidence needed: Confirm the server-side expiry policy for purchased balance with the backend owner; the source alone may not show it.
Exceptions:
  - Promotional or earned credits that were not purchased.
Full procedure and acceptance criteria: `qualityguard rules explain APL-IAP-005`

## APL-IAP-006 Free trial duration and subsequent charges disclosed
high | mandatory | fix risk moderate | autofix none | requires: mobileApp, purchases
Intent: 3.1.1 requires non-subscription trials to disclose duration, content that stops being accessible and downstream charges before the trial starts, using the prescribed trial model.
Checks:
  - Inspect trial UI copy for duration and post-trial price.
Mode: ai-assisted. Look in: **/*.swift | **/*.dart | **/*.kt | **/*.tsx | **/*paywall* | **/*trial* | **/*intro*
FAIL when:
  - Trial offered with no duration or post-trial price text on the paywall.
PASS/ACCEPT when:
  - Trial duration and post-trial price displayed next to the trial call to action.
  - Trial terms rendered by a paywall SDK template that includes duration and post-trial price.
Human evidence needed: Compare the paywall copy with the introductory offer configured for the subscription in App Store Connect. A human checks the App Store Connect side.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-IAP-006`

## APL-IAP-007 Subscription offers ongoing value for at least 7 days
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: 3.1.2(a) requires subscriptions to give ongoing value, with a minimum period of 7 days, and be available on all the user's devices.
Checks:
  - Review subscription product durations and cross-device entitlement behavior.
Mode: manual. Look in: No reliable source signal; judgment about subscription content value.
FAIL when:
  - Subscription grants a one-time item with no ongoing value.
PASS/ACCEPT when:
  - Each subscription has ongoing content or service for at least 7 days.
  - Recurring content updates or a service that is used across the subscription period.
Human evidence needed: A human writes, per subscription product ID, the ongoing value offered and its duration, and keeps it with the release notes. Do not automate App Store Connect.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-IAP-007`

## APL-IAP-008 Subscription benefits described before asking to subscribe
high | mandatory | fix risk moderate | autofix none | requires: mobileApp, purchases
Intent: 3.1.2(c) requires clearly describing what the subscriber gets for the price before asking.
Checks:
  - Inspect paywall for feature description, price and renewal terms.
Mode: ai-assisted. Look in: **/*paywall* | **/*subscription* | **/*.swift | **/*.dart | **/*.kt | **/*.tsx
FAIL when:
  - Subscribe button shown with no benefits text reachable before the purchase sheet.
PASS/ACCEPT when:
  - Benefits are visible on the paywall before the subscribe action.
  - Benefits shown on a screen navigated to before the subscribe action, with the subscribe button below them.
Runtime check: Open the paywall from a cold start and confirm the benefits are visible before the subscribe button is tapped.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-IAP-008`

## APL-IAP-009 Subscription upgrades and downgrades are seamless
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp, purchases
Intent: 3.1.2(b) requires seamless plan changes and prevents accidental multiple subscriptions.
Checks:
  - Verify tiers share a subscription group and test switching.
Mode: ai-assisted. Look in: **/*.swift | **/*.dart | **/*.kt | **/*.tsx | **/*subscription* | **/*paywall* | **/*upgrade*
FAIL when:
  - Multiple tiers in one group with no upgrade or downgrade path.
  - Entitlement not refreshed after a tier change.
PASS/ACCEPT when:
  - Tier change reachable, handled by StoreKit or an SDK, and entitlements refreshed.
  - Changes handled by the platform's subscription management sheet with entitlements refreshed on return.
Runtime check: With a sandbox subscription on one tier, switch to another tier and confirm the entitlement matches the new tier without a second purchase.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-IAP-009`

## APL-IAP-010 Purchase calls to action outside IAP restricted by storefront
high | conditional | fix risk moderate | autofix none | requires: mobileApp, paymentProvider
Intent: 3.1.1(a) says outside the US storefront apps may not include calls to action to buy elsewhere unless entitled; the rule must not be applied to the US storefront.
Checks:
  - Find every call to action, link or button that sends users to purchase outside in-app purchase.
  - Confirm each such path is either absent in the storefront where it would be restricted, or covered by an external purchase entitlement or API in the build.
Mode: ai-assisted. Look in: **/*.swift | **/*.dart | **/*.kt | **/*.tsx | **/*.plist | **/*.entitlements | pubspec.yaml
FAIL when:
  - Purchase call to action leading to an external checkout with no external purchase entitlement or API.
PASS/ACCEPT when:
  - No external purchase call to action, or the external purchase mechanism is declared in the build.
  - Links to account management or help pages with no purchase call to action.
Exceptions:
  - US storefront; apps with granted entitlements.
Full procedure and acceptance criteria: `qualityguard rules explain APL-IAP-010`

## APL-IAP-011 Apps using other purchase methods do not push alternatives in-app
medium | conditional | fix risk moderate | autofix none | requires: mobileApp, paymentProvider
Intent: 3.1.3 lets qualifying apps use other methods but not encourage alternatives in-app, except under listed carve-outs.
Checks:
  - Verify the claimed 3.1.3 category and review in-app text for steering language.
Mode: ai-assisted. Look in: **/*.swift | **/*.dart | **/*.kt | **/*.tsx | **/*payment* | **/*checkout* | **/*alternative*
FAIL when:
  - Digital features bought through a non-IAP payment method with in-app prompts pushing that method.
PASS/ACCEPT when:
  - No non-IAP payment for digital goods, or no in-app promotion of it.
  - Payment providers used only for physical goods or services outside the app.
Human evidence needed: If the app claims an exception to this rule, a human confirms the claim and its wording in the App Store Connect review notes. Do not automate App Store Connect.
Exceptions:
  - US storefront and 3.1.1(a)/3.1.3(a) paths.
Full procedure and acceptance criteria: `qualityguard rules explain APL-IAP-011`

## APL-IAP-012 Cryptocurrency features meet 3.1.5
high | conditional | fix risk moderate | autofix none | requires: mobileApp
Intent: 3.1.5 limits crypto wallets, on-device mining, exchanges and ICOs and bars paying currency for tasks.
Checks:
  - Review the feature set against 3.1.5(i)-(v); enrollment type and licensing are account facts.
Mode: manual. Look in: Triage hints only: **/*wallet*, **/*crypto*, **/*web3*, **/*token*, **/*nft*, package names such as web3, ethers, walletconnect.
FAIL when:
  - Crypto feature shipped without a documented compliance decision.
PASS/ACCEPT when:
  - No crypto feature, or a documented decision that the feature meets the section.
  - No crypto features at all.
Human evidence needed: A human writes the crypto feature inventory and the compliance decision, linked to the release ticket. Do not claim policy text that is not in the team's copy of the guidelines.
Exceptions:
  - Cloud mining is permitted.
Full procedure and acceptance criteria: `qualityguard rules explain APL-IAP-012`

## APL-IAP-013 IAP items complete and visible to App Review
high | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: 2.1(b) requires IAP to be complete, up to date, visible and functional for the reviewer.
Checks:
  - Confirm products are submitted, reachable in the review build and explained in notes. ASC product state is not in source.
Mode: manual. Look in: No source evidence; product records are in App Store Connect. Triage: purchase product IDs in code (StoreKit, in_app_purchase, RevenueCat configs).
FAIL when:
  - A product ID in code missing from App Store Connect, or missing metadata or review screenshot.
PASS/ACCEPT when:
  - Every product ID in code has a complete record and a reviewer path.
  - Products submitted in the same version as the build, with a review note.
Human evidence needed: App Store Connect in-app purchase list for the app: screenshot of the product list with each product ID, its status and review screenshot, and the reviewer note path. A human does this by hand.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-IAP-013`

## APL-IAP-014 Promoted in-app purchases handled via transaction observer
medium | conditional | fix risk moderate | autofix none | requires: mobileApp, purchases
Intent: 2.3.2 requires promoted IAPs to handle the SKPaymentTransactionObserver method so purchases complete on launch.
Checks:
  - Find the observer registration and the promoted-purchase delegate method.
Mode: ai-assisted. Look in: **/*.swift | **/*.m | **/*.dart | **/*.kt | **/*Promot* | **/*AppDelegate* | **/*.swift
FAIL when:
  - No observer for promoted purchases while promotions are enabled in App Store Connect.
PASS/ACCEPT when:
  - Observer registered at launch and promoted purchases completed in-app.
  - Promoted purchase handled by an IAP SDK observer registered at launch.
Runtime check: Start a promoted purchase from the App Store page on a sandbox device and confirm the app completes it on launch.
Exceptions:
  - StoreKit 2-only apps use equivalent Transaction listeners.
Full procedure and acceptance criteria: `qualityguard rules explain APL-IAP-014`

## APL-IAP-015 No IAP currency for real-money gaming
high | mandatory | fix risk moderate | autofix none | requires: mobileApp, purchases
Intent: 5.3.3 states apps may not use IAP to buy credit or currency for real-money gaming.
Checks:
  - Find IAP products that fund wagers.
Mode: ai-assisted. Look in: **/*.swift | **/*.dart | **/*.kt | **/*.ts | **/*casino* | **/*gambl* | **/*wager* | **/*bet*
FAIL when:
  - IAP currency used to place real-money bets or redeemable for real money.
PASS/ACCEPT when:
  - No real-money gaming, or IAP currency has no real-money path.
  - Game with IAP currency that has no real-money wagering or cash-out path.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-IAP-015`
