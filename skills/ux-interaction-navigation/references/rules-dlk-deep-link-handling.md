# dlk-deep-link-handling: rule instructions

Generated from the rule registry. Do not edit by hand.

## DLK-LNK-001 Verified app links or universal links
high | conditional | fix risk moderate | autofix none | requires: deepLinks
Intent: Prevent link hijacking by other apps.
Checks:
  - Check Android assetlinks and iOS apple-app-site-association are configured and match the app identifiers.
Mode: runtime. Look in: android/app/src/main/AndroidManifest.xml (intent-filter with android:autoVerify, android:scheme="https", android:host) | iOS *.entitlements (com.apple.developer.associated-domains with applinks:<host>) and Info.plist | Flutter/RN config: app_links, uni_links, go_router, expo app.json (scheme, associatedDomains, intentFilters)
FAIL when:
  - https intent filter without android:autoVerify="true" for a host used in links
  - associated-domains entitlement missing a host used by the app
  - assetlinks.json missing, or package or fingerprint mismatch
  - apple-app-site-association missing or appID does not match the bundle identifier
PASS/ACCEPT when:
  - autoVerify set and assetlinks.json lists the package and fingerprint
  - AASA served over HTTPS with the correct appID and paths
  - Entitlement host matches the verified domain
  - Custom scheme links used only for internal navigation (exception in this rule)
  - Association file served from a different documented path that the platform accepts
  - Hosts that redirect the association file under the same domain without a 404
Runtime check: Run curl -sI on https://<host>/.well-known/assetlinks.json and https://<host>/.well-known/apple-app-site-association (HTTP 200, JSON, no redirect). On Android run 'adb shell pm get-app-links <package>' and expect verified state for the host.
Exceptions:
  - Custom-scheme-only internal links.
Full procedure and acceptance criteria: `qualityguard rules explain DLK-LNK-001`

## DLK-LNK-002 Link parameters validated
high | conditional | fix risk moderate | autofix none | requires: deepLinks
Intent: Prevent unsafe navigation or injection.
Checks:
  - Check path and query parameters are validated and typed before use.
Mode: ai-assisted. Look in: Deep link handlers (identifiers: getInitialLink, getInitialUri, uriLinkStream, app_links, uni_links, onNewIntent, intent.data, getIntent, continue userActivity, webpageURL, Linking.addEventListener, onGenerateRoute, RouteSettings, go_router path parameters, navigation linking config) | Code that consumes link parameters (WebView load, Intent construction, raw SQL, file path, http client calls)
FAIL when:
  - Query parameter passed directly to WebView load or an Intent without validation
  - int.parse or Int(...) on link input without a try or fallback that crashes the app
  - Path parameter concatenated into a file path or query
PASS/ACCEPT when:
  - Parameters parsed with explicit type checks and fallback to a safe screen
  - Allowlisted schemes and hosts before any navigation
  - Typed router that rejects invalid parameters before the handler
  - Parameter used only as an identifier looked up in an allowlisted local map
Exceptions:
  - Parameters parsed by a typed router that rejects invalid input.
Full procedure and acceptance criteria: `qualityguard rules explain DLK-LNK-002`

## DLK-LNK-003 Cold-start deep link handled
high | conditional | fix risk moderate | autofix none | requires: deepLinks
Intent: Support link launch.
Checks:
  - Check the launching link is processed after startup initialization.
Mode: ai-assisted. Look in: Initial link retrieval (identifiers: getInitialLink, getInitialUri, getInitialURL, getLaunchUrl, intent.data in onCreate, launchOptions[UIApplication.LaunchOptionsKey.url], app_links initialLink, Linking.getInitialURL) | Splash, bootstrap and auth redirect code run at startup
FAIL when:
  - Initial link read before the router exists and the result is dropped
  - Splash redirect to home overwrites the initial link
  - Launch URL in launchOptions never consumed
PASS/ACCEPT when:
  - Initial link stored and applied once the router is ready
  - Link survives auth and splash redirects
  - Framework router that applies the initial location itself
  - App with a single entry screen (exception)
Exceptions:
  - Apps with a single entry screen.
Full procedure and acceptance criteria: `qualityguard rules explain DLK-LNK-003`

## DLK-LNK-004 Warm-start deep link handled
medium | recommendation | fix risk low | autofix none | requires: deepLinks
Intent: Support links while running.
Checks:
  - Check onNewIntent or continue-user-activity handlers route links.
Mode: ai-assisted. Look in: Android: Activity.onNewIntent overrides and launchMode singleTop/singleTask in AndroidManifest.xml | iOS: scene(_:openURLContexts:), scene(_:continue:), application(_:open:options:), continueUserActivity handlers | Streams: app_links uriLinkStream, uni_links linkStream, Linking.addEventListener('url')
FAIL when:
  - Only cold-start link handling exists
  - onNewIntent not overridden while launchMode is singleTop or singleTask
  - Stream subscribed but results ignored
PASS/ACCEPT when:
  - Warm link and cold link both reach the router
  - onNewIntent routes the new intent data
  - Framework stream that feeds the same router used at cold start
  - App with a single entry screen
Exceptions:
  - Apps with a single entry screen.
Full procedure and acceptance criteria: `qualityguard rules explain DLK-LNK-004`

## DLK-LNK-005 Auth-gated link resumes after sign-in
medium | recommendation | fix risk low | autofix none | requires: deepLinks, userAuthentication | confirm: The destination of a deep link requires a signed-in user
Intent: Preserve user intent.
Checks:
  - Check protected links save the destination and resume after login.
Mode: ai-assisted. Look in: Auth guards and redirects (identifiers: redirect, returnTo, redirectTo, next=, pendingRoute, pendingLink, guard, redirectGuard, Navigator push to login, router.replace('/login')) | Login success handlers
FAIL when:
  - Unauthenticated link redirects to home or login with the target lost
  - Stored target never cleared and reused on the next login
PASS/ACCEPT when:
  - Target stored and restored after sign-in
  - Return target validated to in-app routes only
  - Login redirect with return parameter validated against an allowlist of in-app routes
  - Public screens that need no sign-in
Exceptions:
  - Links to public screens.
Full procedure and acceptance criteria: `qualityguard rules explain DLK-LNK-005`

## DLK-LNK-006 Unknown link falls back gracefully
medium | recommendation | fix risk low | autofix none | requires: deepLinks
Intent: Avoid dead ends.
Checks:
  - Check unmatched links open a home or not-found screen.
Mode: ai-assisted. Look in: Router fallback (identifiers: onUnknownRoute, errorBuilder, notFound, unknown, fallback, default:, '*' route, NavHostController fallback, Expo Router +not-found)
FAIL when:
  - Router throws on an unknown path
  - Unmatched link shows a blank or stuck screen
  - Null route dereferenced for unknown input
PASS/ACCEPT when:
  - Unknown path opens home or not-found screen
  - Malformed link handled without crash
  - Router with a built-in not-found route
  - Unmatched links ignored by design with the app opening its default screen
Exceptions:
  - Routers with a built-in not-found route.
Full procedure and acceptance criteria: `qualityguard rules explain DLK-LNK-006`

## DLK-LNK-007 Deferred deep link after install
low | recommendation | fix risk trivial | autofix none | requires: deepLinks | confirm: The app relies on install attribution or deferred deep links to route the first launch
Intent: Preserve campaign destinations.
Checks:
  - Check install attribution passes destination to first launch if marketing relies on it.
Mode: ai-assisted. Look in: Attribution SDK setup (identifiers: AppsFlyer, appsflyer, Branch, branch_sdk, Adjust, deferred, onInstallConversionData, onDeepLinking, deferredDeepLink, install_referrer, InstallReferrerClient)
FAIL when:
  - Deferred callback received but destination ignored
  - Destination applied on every launch instead of the first
PASS/ACCEPT when:
  - First-launch destination routed once
  - Callback result handled by the router
  - Attribution SDK that routes the deferred link through the same deep link handler
  - App without install campaigns
Human evidence needed: Attribution dashboard showing the campaign link and destination, and a test install from that link on a device with no prior install, recording the screen reached.
Exceptions:
  - Apps without install campaigns.
Full procedure and acceptance criteria: `qualityguard rules explain DLK-LNK-007`

## DLK-LNK-008 Back stack sensible after link
low | recommendation | fix risk trivial | autofix none | requires: deepLinks
Intent: Avoid trapping users.
Checks:
  - Check deep link target has an appropriate parent back path.
Mode: ai-assisted. Look in: Link navigation calls (identifiers: navigate, push, go(, replace, popUntil, pushAndRemoveUntil, setStack, TaskStackBuilder, NavDeepLink, deepLink builder, context.go, router.navigate, NavigationPath, setNavigationStack)
FAIL when:
  - Link replaces the whole stack with a single screen and Back exits the app unexpectedly
  - Target deep in a flow opened with no parent path
PASS/ACCEPT when:
  - Parent path built before the target
  - Back returns to a sensible screen
  - Framework that synthesizes the parent stack from route hierarchy
  - Single-screen flows where Back should close the app
Exceptions:
  - Single-screen flows.
Full procedure and acceptance criteria: `qualityguard rules explain DLK-LNK-008`

## DLK-LNK-009 Web fallback for links
low | recommendation | fix risk trivial | autofix none | requires: deepLinks
Intent: Support users without the app.
Checks:
  - Check link URLs resolve to a web page or store page when the app is absent.
Mode: runtime. Look in: Web hosting or routes for the link host (identifiers: public/, pages/, app/, .well-known, landing, redirect rules, firebase.json hosting rewrites, vercel.json, netlify.toml) | Store fallback URLs (apps.apple.com, play.google.com/store/apps/details)
FAIL when:
  - Shared link returns 404 on the web host
  - No store or web destination for a path that users can open without the app
PASS/ACCEPT when:
  - Each shared path returns a page or redirects to the store listing
  - Internal-only schemes that are never shared (exception)
  - Web page that shows the content and an install prompt
Runtime check: For each shared path run curl -sIL on the https URL and expect HTTP 200 or a redirect to a web page or the App Store or Play listing.
Exceptions:
  - Internal-only schemes.
Full procedure and acceptance criteria: `qualityguard rules explain DLK-LNK-009`

## DLK-LNK-010 Intent filters not overly broad
medium | recommendation | fix risk low | autofix none | requires: deepLinks
Intent: Prevent unintended handling.
Checks:
  - Check manifest intent filters specify host and path patterns.
Mode: ai-assisted. Look in: android/app/src/main/AndroidManifest.xml (intent-filter with BROWSABLE category, android:scheme, android:host, android:pathPrefix, android:pathPattern, android:pathPath) | Merged manifest from libraries (build/intermediates/merged_manifests)
FAIL when:
  - BROWSABLE filter with no android:host
  - Filter matches any path on a shared host the app does not own
  - Generic custom scheme declared with no host
PASS/ACCEPT when:
  - Filters match only owned hosts and path patterns
  - Library filters reviewed in the merged manifest
  - Browsable catch-all filter documented as intentional
  - Internal-only action filters that are not BROWSABLE
Exceptions:
  - Browsable catch-all intended by design.
Full procedure and acceptance criteria: `qualityguard rules explain DLK-LNK-010`
