# pay-purchase-flow: rule instructions

Generated from the rule registry. Do not edit by hand.

## PAY-PUR-001 Purchase completion acknowledged and finished
critical | conditional | fix risk high | autofix none | requires: purchases
Intent: Prevent refunds of unacknowledged Play purchases and stuck StoreKit transactions.
Checks:
  - Check Android purchases are acknowledged within three days and iOS transactions are finished after delivery.
Mode: ai-assisted. Look in: **/*.{dart,kt,java,swift,m,ts,tsx,js} | BillingClient, acknowledgePurchase, consumeAsync, queryPurchasesAsync | SKPaymentQueue, finishTransaction, Transaction.finish(), SKPaymentTransactionObserver | in_app_purchase completePurchase, purchases_flutter, RevenueCat, react-native-iap finishTransaction
FAIL when:
  - A success callback grants access but no acknowledge, consume or finish call exists anywhere in the purchase flow
  - Consumable products are never consumed on Android, so repeat purchases fail with ITEM_ALREADY_OWNED
PASS/ACCEPT when:
  - Every success path calls acknowledgePurchase, consumeAsync, finishTransaction or Transaction.finish() after delivery
  - Acknowledgement or finish is reached on app relaunch for transactions left pending by an interrupted flow
  - Purchase SDK configured to finish or acknowledge transactions automatically
  - Server-side acknowledgement through the Google Play Developer API or App Store Server API, when it runs within three days of purchase
Runtime check: In a sandbox build, buy a consumable and a non-consumable on each platform, kill the app before the purchase callback completes, relaunch, and confirm the purchase is acknowledged or finished (Play: acknowledgementState is ACKNOWLEDGED; iOS: no unfinished transaction is returned by Transaction.unfinished).
Exceptions:
  - Consumables handled by an equivalent server flow.
Full procedure and acceptance criteria: `qualityguard rules explain PAY-PUR-001`

## PAY-PUR-002 Entitlement verified server-side
critical | conditional | fix risk high | autofix none | requires: purchases
Intent: Prevent client-side fraud.
Checks:
  - Check receipts or purchase tokens are verified on a server before granting paid access.
Mode: ai-assisted. Look in: **/*.{dart,kt,java,swift,ts,tsx,js,py,go,rb,php} | purchaseToken, purchase_token, transactionId, signedTransactionInfo, jws, receipt data sent to an API | androidpublisher, purchases.products.get, purchases.subscriptionsv2, App Store Server API, Transaction.verify | server route or handler that receives a purchase and writes entitlement or plan fields
FAIL when:
  - Paid feature unlocks from the purchase callback alone with no request carrying the purchase token to a backend
  - Backend writes an entitlement from a client-supplied flag, price or product id without calling Google or Apple
PASS/ACCEPT when:
  - Backend validates the purchase token or signed transaction with the store API before writing entitlement
  - Client reads entitlement state from the backend response, not from local purchase data
  - Entitlement provider (RevenueCat or similar) whose server validates receipts and is queried as the source of truth
  - Server-to-server notifications that re-verify entitlement before access is granted
  - On-device entitlement derived from the store purchase stream when the app has no backend and no server-gated content
Runtime check: Send a forged or replayed purchase token and an altered signed transaction to the verification endpoint; confirm each is rejected and no entitlement row is created or changed.
Exceptions:
  - Offline-only low-risk cosmetics documented.
Full procedure and acceptance criteria: `qualityguard rules explain PAY-PUR-002`

## PAY-PUR-003 Pending purchases handled
high | conditional | fix risk moderate | autofix none | requires: purchases
Intent: Support delayed payments.
Checks:
  - Check pending states are shown and do not grant entitlement until completed.
Mode: ai-assisted. Look in: **/*.{dart,kt,java,swift,ts,tsx,js} | PurchaseState.PENDING, purchase.pending, getPurchaseState, PurchaseStatus.pending | SKPaymentTransactionStateDeferred, Product.PurchaseResult.pending, Ask to Buy handling | purchase listener branches that map store states to UI state
FAIL when:
  - Pending result is treated as success and unlocks access
  - Pending state falls through to a generic error or to a default branch that grants access
PASS/ACCEPT when:
  - Pending branch displays a pending message and grants nothing
  - A subsequent purchased event triggers the entitlement grant
  - Purchase SDK that exposes pending as its own state and gates entitlement until purchased
  - Products where the platform cannot produce a pending state
Runtime check: With a test account that triggers a pending or deferred state (iOS Ask to Buy with a child account, or a Play test setup that returns PENDING), start a purchase and confirm the app shows a pending state and no paid content unlocks until approval.
Exceptions:
  - Products where the platform has no pending flow.
Full procedure and acceptance criteria: `qualityguard rules explain PAY-PUR-003`

## PAY-PUR-004 Cancelled purchase handled quietly
medium | recommendation | fix risk low | autofix none | requires: purchases
Intent: Avoid error UI on user cancel.
Checks:
  - Check user cancellation is handled without error dialogs and state resets.
Mode: ai-assisted. Look in: **/*.{dart,kt,java,swift,ts,tsx,js} | userCancelled, USER_CANCELED, BillingResponseCode.USER_CANCELED, SKErrorPaymentCancelled, PurchaseResult.userCancelled | catch or error callbacks around purchase and restore calls | purchase loading flags such as isPurchasing, isLoading, busy
FAIL when:
  - Any cancellation path shows an error message
  - Loading indicator remains visible after the user cancels
PASS/ACCEPT when:
  - Cancellation branch resets loading state and returns to the paywall without an error message
  - Cancellation silently dismissed by a purchase SDK's paywall UI
  - Cancellation logged to analytics only, with no user-facing message
Exceptions:
  - Analytics that deliberately record cancellation.
Full procedure and acceptance criteria: `qualityguard rules explain PAY-PUR-004`

## PAY-PUR-005 Failed purchase errors surfaced
medium | recommendation | fix risk low | autofix none | requires: purchases
Intent: Let users recover.
Checks:
  - Check purchase failures show a retry or support path.
Mode: ai-assisted. Look in: **/*.{dart,kt,java,swift,ts,tsx,js} | PurchaseResult.error, SKError, BillingResponseCode non-OK, PurchasesErrorCode, purchase error callbacks | try/catch or .catch blocks around purchase and restore calls | snackbar, toast, alert or dialog calls inside those blocks
FAIL when:
  - A catch block only logs the error and returns
  - Failure shows only a raw exception or numeric error code with no retry or support path
PASS/ACCEPT when:
  - Failure branch shows an actionable localized message with a retry or support option
  - Hosted paywall SDK UI that shows its own error with retry
  - Central error handler that wraps purchase calls and renders a retry dialog
Exceptions:
  - Errors handled by a hosted paywall SDK.
Full procedure and acceptance criteria: `qualityguard rules explain PAY-PUR-005`

## PAY-PUR-006 Restore purchases available
critical | conditional | fix risk high | autofix none | requires: purchases
Intent: Meet store rules and user expectations.
Checks:
  - Check a visible restore action exists and re-syncs entitlements.
Mode: ai-assisted. Look in: **/*.{dart,kt,java,swift,ts,tsx,js} | restorePurchases, restoreTransactions, syncPurchases, AppStore.sync, queryPurchasesAsync | Transaction.currentEntitlements, SKPaymentQueue.restoreCompletedTransactions | UI strings matching 'Restore' in paywall and settings screens
FAIL when:
  - No restore control exists on the paywall or in settings or account screens
  - Restore handler does not call any platform, SDK or backend re-sync function
PASS/ACCEPT when:
  - Visible restore action calls restore or sync and refreshes entitlement state afterwards
  - Restore reports a result to the user, including when nothing is found
  - Restore implemented inside a paywall SDK component that is rendered on the paywall
  - Apps with only consumables, where restore is not applicable (per exceptions)
Human evidence needed: Screenshot of the paywall and settings screens in a release build showing the restore control, plus the App Store or Play purchase history for a test account that confirms restored access.
Exceptions:
  - Apps with only consumables.
Full procedure and acceptance criteria: `qualityguard rules explain PAY-PUR-006`

## PAY-PUR-007 Transaction updates listener active at launch
high | conditional | fix risk moderate | autofix none | requires: purchases
Intent: Catch purchases completed outside the flow.
Checks:
  - Check the transaction or purchase update listener is registered at app start.
Mode: ai-assisted. Look in: **/*.{dart,kt,java,swift,m,ts,tsx,js} | Transaction.updates, SKPaymentQueue.default().add, addTransactionObserver, PurchasesUpdatedListener, purchaseStream | AppDelegate didFinishLaunching, Application.onCreate, main() or app entry init code | listener registration inside a screen or widget lifecycle (initState, onMounted, useEffect)
FAIL when:
  - Listener is registered only inside a paywall or purchase screen and removed on dispose
  - Updates that arrive when the user is not on the paywall are ignored
PASS/ACCEPT when:
  - Listener is registered during app startup and handles updates on every screen
  - Purchase SDK that registers its transaction listener internally when configured at startup
  - Launch-time processing of unfinished transactions through an equivalent recovery routine
Runtime check: Start a sandbox purchase, force-quit the app before completion, relaunch on a different screen, and confirm the purchase is processed and entitlement granted without a new purchase attempt.
Exceptions:
  - Paywall SDKs that register listeners internally.
Full procedure and acceptance criteria: `qualityguard rules explain PAY-PUR-007`

## PAY-PUR-008 Purchase tied to user account
high | conditional | fix risk moderate | autofix none | requires: purchases
Intent: Avoid wrong-account entitlements.
Checks:
  - Check purchases are linked using appAccountToken or obfuscated account id.
Mode: ai-assisted. Look in: **/*.{dart,kt,java,swift,ts,tsx,js} | appAccountToken, Product.PurchaseOption.appAccountToken, applicationUsername | setObfuscatedAccountId, setObfuscatedProfileId, BillingFlowParams | Purchases.configure with appUserID, logIn, identify calls of a purchase SDK | purchase request construction code that is passed the signed-in user id
FAIL when:
  - Purchase request carries no account identifier and entitlement is stored only per device
  - Account identifier is a constant or hardcoded value
PASS/ACCEPT when:
  - Purchase request carries a per-user identifier and the backend records that identifier with the purchase
  - Purchase SDK logged in with the app user id before purchase
  - Anonymous device-bound purchases that the project documents as an exception
Exceptions:
  - Anonymous device-bound purchases.
Full procedure and acceptance criteria: `qualityguard rules explain PAY-PUR-008`

## PAY-PUR-009 Prices shown from store
medium | recommendation | fix risk low | autofix none | requires: purchases
Intent: Avoid wrong currencies or prices.
Checks:
  - Check displayed prices come from store product details, not hardcoded strings.
Mode: ai-assisted. Look in: **/*.{dart,kt,java,swift,ts,tsx,js,vue,html} | displayPrice, formattedPrice, localizedPrice, priceString, priceLocale, skProduct.price | ProductDetails.oneTimePurchaseOfferDetails, pricingPhases, subscriptionOfferDetails | string literals containing currency symbols or codes such as '$', 'EUR' or 'USD' placed next to product names
FAIL when:
  - A numeric price with currency symbol is a string literal in UI code for an in-app product
  - Price is computed from a hardcoded number and rendered without store product details
PASS/ACCEPT when:
  - Price text is rendered from displayPrice, formattedPrice, localizedPrice or priceString of the store product
  - Price text fetched from a backend that itself mirrors store product details
  - Marketing copy that contains no price amount
Exceptions:
  - Marketing copy without prices.
Full procedure and acceptance criteria: `qualityguard rules explain PAY-PUR-009`

## PAY-PUR-010 Consumable delivery idempotent
high | conditional | fix risk moderate | autofix none | requires: purchases
Intent: Prevent double crediting.
Checks:
  - Check delivery of consumables is keyed by transaction ID.
Mode: ai-assisted. Look in: **/*.{dart,kt,java,swift,ts,tsx,js,py,go,rb,php,sql} | consumeAsync, consumePurchase, Transaction.finish, finishTransaction | grant or credit functions: addCoins, grantCredits, creditBalance, increment balance | unique constraints or tables keyed on transactionId, orderId, purchaseToken or originalTransactionId
FAIL when:
  - Grant increments a balance on every purchase callback with no stored transaction identifier
  - Grant checks only product id, so a replayed transaction credits again
PASS/ACCEPT when:
  - Grant checks a processed-transaction record or unique key before crediting, and a replay returns without a second credit
  - Server-side deduplication on purchaseToken or transactionId enforced by a database unique index
  - Apps without consumable products
Runtime check: Deliver the same consumable transaction twice (kill the app after grant but before finish, then relaunch, or replay the server notification) and confirm the balance increases exactly once.
Exceptions:
  - Apps without consumables.
Full procedure and acceptance criteria: `qualityguard rules explain PAY-PUR-010`

## UX-TXT-001 Prices and amounts are never truncated
high | conditional | fix risk low | autofix none | requires: none | confirm: The app displays prices, totals, balances or fees to the user
Intent: Stop prices, totals and balances from being cut so users see the exact amount they will pay.
Checks:
  - Find text widgets that render prices, totals, fees, balances or quantities with a line limit, text-overflow or a fixed width
  - Check whether the clipped part can hold digits, decimals or the currency code (for example 1,299.00 shown as 1,29...)
  - Check whether the full amount is reachable through a tooltip, expand control, detail screen, copy action or semantics label
Mode: ai-assisted. Look in: Flutter: Text( with maxLines or overflow inside Row, ListTile title, Chip or fixed-width SizedBox that wraps price widgets in lib/**/*.dart | SwiftUI: Text with lineLimit(1) or truncationMode near price, total or amount identifiers in **/*.swift | Compose: Text with maxLines or TextOverflow.Ellipsis near price or total in **/*.kt; Android TextView with ellipsize near price views | Web: text-overflow: ellipsis, line-clamp or white-space: nowrap on elements rendering price, total or fee in **/*.css, **/*.tsx, **/*.vue
FAIL when:
  - A price, total or fee is rendered with maxLines, lineLimit or text-overflow and no full value is reachable, so trailing digits or the currency code can disappear
  - A fixed-width container sized for a short price cuts a longer localized amount with no wrapping or detail path
PASS/ACCEPT when:
  - Amounts render in full at the largest text size and with the longest tested locale
  - Any truncated amount is backed by a full-value path
  - Price text with an ellipsis plus a tooltip, detail screen or expand control that shows the full amount
  - Amount in a flexible or wrapping slot (Expanded, flex with minWidth 0, layoutPriority) so it is never cut
  - Abbreviated amount in a summary chart where the detail view repeats the exact figure
Runtime check: Set the largest text size, use a locale with a long currency format and a price of at least 1,000,000, and check the product card, cart and checkout. Confirm no digit or currency code is cut and that any truncated amount opens its full value.
Exceptions:
  - Amounts in a chart axis or dense table where the exact figure is shown in a detail view or tooltip
Full procedure and acceptance criteria: `qualityguard rules explain UX-TXT-001`

## TPS-RES-002 Payment provider outage leaves no order in an unknown state
high | conditional | fix risk moderate | autofix none | requires: paymentProvider
Intent: When the payment provider times out, the order must become pending with a recovery path rather than appearing unpaid or charged without a record.
Checks:
  - Find the payment call and its timeout and error branches on the client and server
  - Check a timeout after the charge request is sent leads to a pending or verify-later state, not a retry that can double charge
  - Check the user gets a status screen or message with a way to check the order later
Mode: ai-assisted. Look in: "**/*.{dart,ts,tsx,js,jsx,swift,kt,py,go,rb}" | Identifiers: PaymentIntent, charge, createPayment, checkout.session, Stripe, Braintree, Adyen, PayPal, timeout, catch
FAIL when:
  - Timeout shows Payment failed and the user taps Pay again, creating a second charge request with a new key
  - Timeout marks the order cancelled on the server while the provider later captures the funds
PASS/ACCEPT when:
  - Timeouts yield a pending state that is verified before any retry, and the user sees a status message
  - Pending status with webhook reconciliation
  - Status poll before any retry
Exceptions:
  - Flows that never call a payment provider synchronously
Full procedure and acceptance criteria: `qualityguard rules explain TPS-RES-002`
