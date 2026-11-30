# sub-entitlements-disclosure: rule instructions

Generated from the rule registry. Do not edit by hand.

## SUB-ENT-001 Entitlement state reflects expiry
critical | conditional | fix risk high | autofix none | requires: none | confirm: App sells auto-renewing subscriptions or time-limited access plans
Intent: Prevent free access after expiry.
Checks:
  - Check access depends on current expiry date or active status from server, not a stored boolean.
Mode: ai-assisted. Look in: **/*.{dart,kt,java,swift,ts,tsx,js,py,go,rb,php} | entitlement or access checks: hasAccess, isPremium, isPro, entitlement getters, subscriptionActive, is_pro | expiry fields: expiresAt, expires_date, expiry, current_period_end, expirationDate, valid_until | time comparisons: DateTime.now, Date.now, new Date(), Instant.now, isAfter, isBefore
FAIL when:
  - Paid access is decided only by a stored isPremium-style boolean that is set on purchase and never cleared
  - No expiry timestamp is compared anywhere in the access path
PASS/ACCEPT when:
  - Access check compares current time to expiry or reads a server status derived from expiry, and expired state removes access
  - Entitlement SDK whose active flag already accounts for expiry and is refreshed from its servers
  - Lifetime purchases that have no expiry (per exceptions)
Runtime check: Use a sandbox subscription or a server-side test record with an expiry in the past, relaunch the app, and confirm paid content is locked.
Exceptions:
  - Lifetime purchases.
Full procedure and acceptance criteria: `qualityguard rules explain SUB-ENT-001`

## SUB-ENT-002 Grace period and billing retry handled
medium | recommendation | fix risk low | autofix none | requires: none | confirm: App sells auto-renewing subscriptions or time-limited access plans
Intent: Avoid abrupt lockout during payment issues.
Checks:
  - Check grace period and account hold states are handled.
Mode: ai-assisted. Look in: **/*.{dart,kt,java,swift,ts,tsx,js,py,go,rb,php} | grace and retry states: isInGracePeriod, GRACE_PERIOD, ACCOUNT_HOLD, billingRetry, past_due, unpaid, billing_issue | subscription status enums and switch statements over them | billing or payment-fix UI strings and manage-payment links
FAIL when:
  - Grace or retry state is not handled and falls to a default that either grants or removes access silently
  - Payment-issue state has no user-facing message or fix path
PASS/ACCEPT when:
  - Grace and retry states map to a defined access rule and show a billing-fix message with an action
  - Apps without grace or retry configuration, where unknown states are not surfaced
  - Web billing that handles past_due through dunning emails and a billing portal link
Human evidence needed: Confirm the grace period and billing retry settings in the store developer console match the access rules the app implements.
Exceptions:
  - Apps without grace period config.
Full procedure and acceptance criteria: `qualityguard rules explain SUB-ENT-002`

## SUB-ENT-003 Subscription price and period disclosed on paywall
high | conditional | fix risk moderate | autofix none | requires: none | confirm: App sells auto-renewing subscriptions or time-limited access plans
Intent: Meet store rules.
Checks:
  - Check paywall shows price, billing period and renewal terms.
Mode: ai-assisted. Look in: **/*.{dart,kt,java,swift,ts,tsx,js,vue,html} | paywall or subscription screens: Paywall, Subscribe, Premium, Pricing, upgrade | price and period text: price, /month, /year, per month, per year, billed, renews, auto-renew | purchase or subscribe buttons and the widgets rendered above them
FAIL when:
  - Purchase button is shown with no price or billing period
  - Renewal terms appear only after the purchase action is tapped
PASS/ACCEPT when:
  - Price, billing period and auto-renewal wording are visible on the paywall before the purchase action
  - Hosted paywall that renders store-provided terms
  - Terms shown on an adjacent screen that the user must pass before purchase
Runtime check: Open the paywall in a release build for each offered product and confirm price, period and renewal text are visible without further navigation.
Exceptions:
  - Hosted paywalls that render store-provided terms.
Full procedure and acceptance criteria: `qualityguard rules explain SUB-ENT-003`

## SUB-ENT-004 Trial terms disclosed
high | conditional | fix risk moderate | autofix none | requires: none | confirm: App offers free trials or introductory prices
Intent: Avoid surprise charges.
Checks:
  - Check free trial length and post-trial price are shown.
Mode: ai-assisted. Look in: **/*.{dart,kt,java,swift,ts,tsx,js,vue,html} | trial and intro terms: freeTrial, trial, introductoryPrice, introOffer, trial_period_days, pricingPhases, offerType | trial copy: 'free trial', 'days free', 'then', 'after trial' | paywall widgets that render trial details
FAIL when:
  - Trial is advertised as free but the post-trial price is absent from the paywall
  - Trial length or end timing is not stated anywhere before purchase
PASS/ACCEPT when:
  - Paywall states the trial length and the post-trial price before purchase
  - Trial terms rendered by a store-provided or hosted paywall component
  - Apps that offer no trial
Exceptions:
  - Apps without trials.
Full procedure and acceptance criteria: `qualityguard rules explain SUB-ENT-004`

## SUB-ENT-005 Cancel instructions or manage link provided
medium | recommendation | fix risk low | autofix none | requires: none | confirm: App sells auto-renewing subscriptions or time-limited access plans
Intent: Support user control.
Checks:
  - Check a manage subscription link or cancel info exists.
Mode: ai-assisted. Look in: **/*.{dart,kt,java,swift,ts,tsx,js,vue,html} | manage or cancel entries: manageSubscription, showManageSubscriptions, manage subscription, cancel subscription, Customer Center, billing portal | store subscription-management calls or links built from store URLs | settings, account and profile screens
FAIL when:
  - No manage, cancel or subscription information exists in the app
PASS/ACCEPT when:
  - Settings or account screen links to the store or web billing management, or explains how to cancel
  - Web billing with its own portal link
  - Purchase SDK customer-center UI launched from the settings screen
Exceptions:
  - Web billing with own portal.
Full procedure and acceptance criteria: `qualityguard rules explain SUB-ENT-005`

## SUB-ENT-006 Paywall dismissible
medium | recommendation | fix risk low | autofix none | requires: none | confirm: App sells auto-renewing subscriptions or time-limited access plans
Intent: Avoid trapping users.
Checks:
  - Check paywalls offer a visible close or skip where store rules and product allow.
Mode: ai-assisted. Look in: **/*.{dart,kt,java,swift,ts,tsx,js,vue,html} | paywall presentation: showPaywall, presentPaywall, paywall route or modal | dismissal blockers: isModalInPresentation, interactiveDismissDisabled, PopScope canPop false, barrierDismissible false, onBackPressed overrides | close or skip controls: close, dismiss, skip, Icons.close, xmark
FAIL when:
  - Paywall cannot be dismissed on either platform and no back or skip path exists
  - Close control is hidden or off-screen with no alternative exit
PASS/ACCEPT when:
  - A visible close or skip control dismisses the paywall without purchase
  - Hard paywall that the product design documents (per exceptions)
  - Paywall skipped by an alternative visible path such as restore or sign-in
Exceptions:
  - Hard paywall apps by product design.
Full procedure and acceptance criteria: `qualityguard rules explain SUB-ENT-006`

## SUB-ENT-007 Terms and privacy linked on paywall
medium | recommendation | fix risk low | autofix none | requires: none | confirm: App sells auto-renewing subscriptions or time-limited access plans
Intent: Meet store requirements.
Checks:
  - Check paywall links to terms of use and privacy policy.
Mode: ai-assisted. Look in: **/*.{dart,kt,java,swift,ts,tsx,js,vue,html} | legal links: terms, privacy, Terms of Use, EULA, Privacy Policy, termsUrl, privacyUrl | link widgets and open calls: Link(, launchUrl, openURL, SFSafariViewController, Linking.openURL | paywall screen files
FAIL when:
  - Paywall has no terms or privacy link
  - Link target is empty, a placeholder or a dead URL in configuration
PASS/ACCEPT when:
  - Paywall includes working terms and privacy links
  - Legal links on an adjacent screen that the user must see before purchase
  - Hosted paywall that includes its own legal links
Runtime check: Tap each legal link on the paywall in a release build and confirm it opens the correct document.
Exceptions:
  - Links provided in a mandatory adjacent screen.
Full procedure and acceptance criteria: `qualityguard rules explain SUB-ENT-007`

## SUB-ENT-008 Entitlement synced across platforms
medium | recommendation | fix risk low | autofix none | requires: none | confirm: App sells auto-renewing subscriptions or time-limited access plans; App has more than one platform or a web client that shares accounts
Intent: Avoid cross-device mismatch.
Checks:
  - Check entitlements are keyed to the account and refreshed on launch and resume.
Mode: ai-assisted. Look in: **/*.{dart,kt,java,swift,ts,tsx,js,py,go,rb,php} | entitlement fetch calls: getEntitlements, fetchSubscription, /me/entitlements, subscription endpoints | lifecycle hooks: AppLifecycleState.resumed, onResume, scenePhase, applicationDidBecomeActive, ProcessLifecycleOwner | entitlement rows keyed by user_id or account_id
FAIL when:
  - Entitlement is stored only on the device and not associated with an account
  - No refresh on launch or resume, so state stays stale
PASS/ACCEPT when:
  - Entitlement is fetched from the backend by account id and refreshed on launch and resume
  - Single-platform app with no shared account
  - Entitlement SDK that syncs its own state on launch and resume
Exceptions:
  - Single-platform apps.
Full procedure and acceptance criteria: `qualityguard rules explain SUB-ENT-008`

## SUB-ENT-009 Plan switch handled via store flows
medium | recommendation | fix risk low | autofix none | requires: none | confirm: App offers more than one subscription plan or tier
Intent: Prevent duplicate subscriptions.
Checks:
  - Check plan changes use the platform's own subscription change flow for store billing, or the provider's proration option for web billing, and do not start a second active subscription.
Mode: ai-assisted. Look in: **/*.{dart,kt,java,swift,ts,tsx,js,py,go,rb,php} | plan change code: changeSubscription, upgrade, downgrade, switchPlan, replacementMode, proration, proration_behavior | purchase calls made while an active subscription exists | subscription SDK upgrade or change methods
FAIL when:
  - Plan switch starts a new purchase while the old subscription remains active
  - Upgrade creates a second recurring subscription for the same account
PASS/ACCEPT when:
  - Plan change replaces or prorates the existing subscription through the platform or provider flow
  - Single-plan app
  - Plan change performed through a subscription SDK's upgrade method
Exceptions:
  - Single-plan apps.
Full procedure and acceptance criteria: `qualityguard rules explain SUB-ENT-009`

## SUB-ENT-010 Server notifications consumed
high | conditional | fix risk moderate | autofix none | requires: none | confirm: App sells auto-renewing subscriptions or time-limited access plans
Intent: Keep state accurate without client.
Checks:
  - Check App Store Server Notifications or Play RTDN feed entitlement updates.
Mode: ai-assisted. Look in: **/*.{ts,js,py,go,rb,php,java,kt,cs} | App Store Server Notifications: signedPayload, notificationType, notificationUUID, DID_RENEW, EXPIRED, REFUND | Google Play real-time developer notifications: Pub/Sub subscriber, subscriptionNotification, SUBSCRIPTION_RENEWED, SUBSCRIPTION_CANCELED, SUBSCRIPTION_EXPIRED | webhook or Pub/Sub handler routes and their verification code
FAIL when:
  - No endpoint or subscriber exists for store server notifications
  - Endpoint accepts notifications without verifying them
PASS/ACCEPT when:
  - A verified handler updates subscription state for renew, cancel, expire and refund notifications
  - Entitlement provider that consumes store notifications and syncs state to the backend
  - Client-only verification apps documented in exceptions
Human evidence needed: Developer console screenshot showing the production server notification URL or Pub/Sub topic configured, plus a log entry of one delivered notification processed by the backend.
Exceptions:
  - Client-only verification apps documented.
Full procedure and acceptance criteria: `qualityguard rules explain SUB-ENT-010`

## SUB-ENT-011 Offline entitlement grace bounded
low | recommendation | fix risk trivial | autofix none | requires: none | confirm: App sells auto-renewing subscriptions or time-limited access plans
Intent: Allow offline use without perpetual access.
Checks:
  - Check cached entitlement has bounded validity offline.
Mode: ai-assisted. Look in: **/*.{dart,kt,java,swift,ts,tsx,js} | local entitlement cache: SharedPreferences, UserDefaults, Keychain, EncryptedSharedPreferences, localStorage, Hive, Room | cache fields: lastVerifiedAt, verifiedAt, cachedUntil, offlineExpiry, cache_expiry | offline or connectivity checks in the access path
FAIL when:
  - Cached paid flag has no timestamp or expiry and is trusted indefinitely
  - Offline access depends only on the cached flag with no bound
PASS/ACCEPT when:
  - Cache has a bounded validity that the access check enforces on each use
  - Fully free apps with no paid content
  - Apps that require online verification for all paid access
Runtime check: Verify a subscription while online, enable airplane mode, advance the device clock past the defined bound, relaunch, and confirm paid content locks.
Exceptions:
  - Fully free apps.
Full procedure and acceptance criteria: `qualityguard rules explain SUB-ENT-011`

## UX-TXT-002 Subscription terms stay fully visible
high | conditional | fix risk low | autofix none | requires: none | confirm: The app sells auto-renewing subscriptions or free trials
Intent: Keep the price per period, trial length, renewal and cancellation terms readable before the user subscribes.
Checks:
  - Find plan-card and paywall text for price per period, trial, introductory offer, renewal and cancellation wording
  - Check each such text for a line limit, text-overflow, fixed height or hidden overflow
  - Check that the full terms are visible or reachable on the same screen before the purchase control
Mode: ai-assisted. Look in: Flutter: Text with maxLines in plan, paywall or PurchaseButton widgets in lib/**/*.dart; search for trial, renew, introductory, per month, per year | SwiftUI: Text with lineLimit on subscription product cards in **/*.swift; StoreKit Product.subscription references | Compose: Text with maxLines in paywall composables in **/*.kt; Google Play Billing product detail rendering | Web/React: line-clamp or text-overflow on pricing cards and checkout summary components in **/*.tsx, **/*.css
FAIL when:
  - Trial length, renewal period or the auto-renewal sentence is cut off in a plan card and no full text exists on the paywall
  - An introductory price or trial end date is hidden by overflow while the subscribe button stays enabled
PASS/ACCEPT when:
  - Every renewal and trial term is readable in full on the paywall at the largest text size
  - Plan card summary truncated while a full terms block is visible on the same screen
  - Terms rendered in a wrapping text block with a height that grows with the content
Runtime check: Open the paywall at the largest text size with a plan that has a trial and an introductory price. Confirm the trial length, price per period, renewal wording and cancellation note are all readable without leaving the screen.
Exceptions:
  - Terms shown in a full-text section on the same paywall, with the card line acting only as a summary
Full procedure and acceptance criteria: `qualityguard rules explain UX-TXT-002`

## UX-TXT-003 Legal and consent text is fully reachable
high | conditional | fix risk low | autofix none | requires: none | confirm: The app shows terms, privacy, refund or consent text to users
Intent: Make sure the text a user agrees to (consent labels, terms, refund and privacy wording) is complete and reachable.
Checks:
  - Find consent checkbox labels and inline legal sentences that describe what the user agrees to
  - Find Terms, Privacy, Refund and disclaimer blocks and check their height and line limits
  - Check that a truncated legal sentence links or expands to the full clause
Mode: ai-assisted. Look in: Flutter: CheckboxListTile title or Text with maxLines near terms, consent, agree, privacy, refund in lib/**/*.dart; SizedBox or Container with fixed height around legal Text | SwiftUI: Toggle or Text with lineLimit near terms or consent wording in **/*.swift | Compose: Checkbox row Text with maxLines and fixed Modifier.height in **/*.kt | Web: checkbox label with overflow hidden, terms container with max-height and no overflow auto in **/*.tsx, **/*.css
FAIL when:
  - A consent checkbox label or legal sentence stating what the user agrees to is clipped and the full text is not linked or expandable
  - Terms or refund text is in a fixed-height box without scroll, so its final clauses cannot be read
PASS/ACCEPT when:
  - Consent and legal text is complete on screen or reachable through a full-text link or scroll
  - Consent label that wraps and grows with its text
  - Summary consent line with a visible link to the complete policy
Runtime check: Open sign-up or checkout at the largest text size. Read the consent label and scroll the terms block to its end. Confirm the full clause is readable or linked.
Exceptions:
  - Short legal labels whose full text is one tap away on a linked policy page
Full procedure and acceptance criteria: `qualityguard rules explain UX-TXT-003`
