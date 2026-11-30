# apple-account-data-policy: rule instructions

Generated from the rule registry. Do not edit by hand.

## APL-PRV-001 Privacy policy link present in the app
high | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: Users must be able to reach the privacy policy from inside the app, as App Review Guideline 5.1.1(i) requires.
Checks:
  - Find a settings, about or onboarding entry that opens the privacy policy URL.
  - The App Store Connect privacy policy URL field cannot be read from source; confirm it manually.
Mode: ai-assisted. Look in: lib/**/*.dart | **/*.swift | **/*.kt | **/*.arb | **/*.strings | **/*settings* | **/*about* | **/*legal* | **/*onboarding*
FAIL when:
  - No reachable in-app route to a privacy policy URL in an app that collects user data.
  - Route exists but the URL is a placeholder.
PASS/ACCEPT when:
  - A reachable in-app route opens the production privacy policy URL.
  - Policy link inside a shared legal or settings screen reached through navigation.
  - Policy shown in a web view opened from the app.
Runtime check: From the main screen, navigate to settings or about and open the privacy policy; confirm it loads.
Human evidence needed: App Store Connect App Information, privacy policy URL field: a human confirms the saved URL equals the URL found in the app.
Exceptions:
  - Apps that collect no data at all still ship a policy link in practice; only waive with a documented review decision.
Full procedure and acceptance criteria: `qualityguard rules explain APL-PRV-001`

## APL-PRV-002 Privacy policy describes the data the code actually collects
high | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: The policy text must identify all data collected, how it is collected and every use, including third-party equal protection (5.1.1(i)).
Checks:
  - Inventory data collected by first-party code and bundled SDKs, then compare with the published policy text.
  - Policy retention, deletion and consent-revocation statements must exist; the legal sufficiency is a human judgment.
Mode: ai-assisted. Look in: pubspec.yaml | ios/Podfile.lock | Package.resolved | **/*.swift | **/*.dart | **/*analytics* | **/*track* | **/*.xcprivacy | **/*user*
FAIL when:
  - Collected data category with no matching policy text.
  - Policy claims 'no data collected' while SDKs collect identifiers.
PASS/ACCEPT when:
  - Every collected category is described in the policy.
  - Policy that describes data categories at a level that covers each collected field.
Human evidence needed: A human compares the policy text with the App Store Connect App Privacy answers for the app (data types collected and their linkage). Do not automate App Store Connect.
Exceptions:
  - Data processed only on device and never transmitted may be described more briefly.
Full procedure and acceptance criteria: `qualityguard rules explain APL-PRV-002`

## APL-PRV-009 In-app account deletion for apps with account creation
critical | mandatory | fix risk moderate | autofix none | requires: mobileApp, userAuthentication
Intent: Guideline 5.1.1(v) states apps supporting account creation must offer account deletion within the app.
Checks:
  - Confirm an in-app account deletion path exists for every account-creation flow.
  - Confirm the deletion path removes or deletes the account on the backend, not only signs the user out or deactivates it.
  - For Sign in with Apple accounts, confirm the deletion path also revokes the Apple token where the provider requires it; the guideline text does not state this, so treat it as best practice.
Mode: ai-assisted. Look in: lib/**/*.dart | **/*.swift | **/*.kt | **/*.ts | **/*account* | **/*delete* | **/*auth* | **/*settings*
FAIL when:
  - Account creation exists with no in-app deletion path.
  - Deletion only logs the user out or deactivates the account.
PASS/ACCEPT when:
  - A reachable in-app deletion removes the account and its data on the backend.
  - Deletion through a web form linked from the app, when the form is reachable in-app and completes the deletion.
  - Soft delete followed by a scheduled hard delete documented in the deletion flow.
Runtime check: Create a test account, use the in-app deletion path, then confirm login fails and the backend record is removed or anonymized.
Human evidence needed: Backend confirmation from the owner of the account store that deletion removes or anonymizes the user's data, with the date and test account used. Not an Apple console check.
Exceptions:
  - A web handoff may be acceptable only when it still is initiated from within the app; regulated-industry flows may need extra steps.
Full procedure and acceptance criteria: `qualityguard rules explain APL-PRV-009`

## APL-PRV-010 App usable without login when no significant account features exist
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp, userAuthentication
Intent: 5.1.1(v) says users should be able to use the app without login where there are no significant account features.
Checks:
  - Review the login gate and determine whether content or functionality exists that is account-independent.
Mode: ai-assisted. Look in: lib/**/*.dart | **/*.swift | **/*.kt | **/*auth* | **/*login* | **/*onboarding* | **/*router*
FAIL when:
  - Login required to see static or generic content with no account-specific feature.
PASS/ACCEPT when:
  - Content usable without login, or the login gate protects account-specific data.
  - Login required because the core feature is per-user data (messaging, saved orders, bookings).
  - Guest mode or demo content available before login.
Exceptions:
  - Apps whose core value is account-based, e.g. messaging or banking.
Full procedure and acceptance criteria: `qualityguard rules explain APL-PRV-010`

## APL-PRV-011 Social login credentials revocable in app and not stored off-device
medium | conditional | fix risk moderate | autofix none | requires: mobileApp, socialLogin | confirm: Social login is offered as a sign-in option (not only as a single-use provider)
Intent: 5.1.1(v) requires a way to revoke social credentials in-app and forbids storing social tokens off-device.
Checks:
  - Check for a disconnect or revoke action for each social provider.
  - Check that provider tokens are not sent to or persisted by your backend unless the provider's own flow requires it; flag for human review.
Mode: ai-assisted. Look in: pubspec.yaml | ios/Podfile.lock | **/*.swift | **/*.dart | **/*sign_in* | **/*apple* | **/*google* | **/*facebook* | **/*auth*
FAIL when:
  - Social login tokens persisted in plain storage or logs.
  - No revocation on logout or deletion for a provider that supports it.
PASS/ACCEPT when:
  - Tokens stored in secure storage and revoked on logout or deletion.
  - Provider SDK sign-out call that revokes the session.
  - Server-side token exchange that is revoked on account deletion.
Exceptions:
  - Server-side sign-in that exchanges tokens for first-party sessions and discards the provider token.
Full procedure and acceptance criteria: `qualityguard rules explain APL-PRV-011`

## APL-PRV-013 Basic contact info requests are optional
low | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: 5.1.1(x) says requests for basic contact info must be optional and features may not depend on it.
Checks:
  - Review sign-up and checkout forms for mandatory name, email or phone fields not needed for the feature.
Mode: ai-assisted. Look in: lib/**/*.dart | **/*.swift | **/*.kt | **/*sign_up* | **/*register* | **/*profile* | **/*form*
FAIL when:
  - Basic contact info required to use an app that does not need it.
  - Optional-looking fields that block submission.
PASS/ACCEPT when:
  - Contact info is optional unless the core function needs it, and the form submits without optional fields.
  - Email required for account recovery when the account needs it.
  - Contact fields required by a feature that the user chose to use.
Exceptions:
  - Fields legally required for the service, such as invoicing.
Full procedure and acceptance criteria: `qualityguard rules explain APL-PRV-013`

## APL-PRV-017 Data not repurposed beyond the consented purpose
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: 5.1.2(ii) prohibits repurposing collected data without further consent.
Checks:
  - Compare declared collection purposes with every downstream use of the same data in analytics, ads and personalization.
Mode: manual. Look in: No reliable source signal; judgment about data use against the consent text. Triage: analytics events, data exports to partners, reuse of user data in marketing.
FAIL when:
  - Data collected for account functions reused for marketing or resale with no consent.
PASS/ACCEPT when:
  - Each data use maps to a consented purpose.
  - Data used only for the consented purpose, with a documented purpose-limitation review.
Human evidence needed: A purpose-to-use map written and signed off by a human, linked to the consent text and the backend data jobs that use the data.
Exceptions:
  - Uses required by law.
Full procedure and acceptance criteria: `qualityguard rules explain APL-PRV-017`

## APL-PRV-018 Contacts and Photos data not used to build databases or inventory other apps
high | mandatory | fix risk moderate | autofix none | requires: mobileApp, runtimePermissions
Intent: 5.1.2(iv) bans building contact databases from user-data APIs and collecting information about other installed apps for analytics or advertising.
Checks:
  - Find uploads of address-book, photo metadata or installed-app lists to a server or SDK.
Mode: ai-assisted. Look in: **/*.swift | **/*.dart | **/*.kt | **/*contact* | **/*photo* | **/*gallery* | **/*installed* | **/*app_list* | **/*upload*
FAIL when:
  - Full contact or photo library upload with no user selection.
  - Code that enumerates other installed apps.
PASS/ACCEPT when:
  - Contacts and photos accessed only for user-selected items.
  - User selects one photo to upload.
  - Contact picker that returns only the chosen contact.
Exceptions:
  - Explicit user-initiated features such as invite-friends, subject to 5.1.2(v).
Full procedure and acceptance criteria: `qualityguard rules explain APL-PRV-018`

## APL-PRV-019 Contacts-based messaging is user initiated with no Select All default
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp, runtimePermissions
Intent: 5.1.2(v) allows contacting people only at the user's individualized initiative, with no Select All default and a preview of the message.
Checks:
  - Inspect invite flows for default-selected recipients and a message preview.
Mode: ai-assisted. Look in: **/*.swift | **/*.dart | **/*.kt | **/*contact* | **/*invite* | **/*friend* | **/*message*
FAIL when:
  - Select All default on the contact list.
  - Automatic messaging to all contacts.
PASS/ACCEPT when:
  - Contacts are chosen individually by the user, with no automatic send.
  - Invite flow where the user picks individual contacts.
Runtime check: Open the invite flow with contact permission granted and confirm no contact is pre-selected and nothing is sent without a tap.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-PRV-019`

## APL-PRV-020 Health and sensor data kept out of marketing and data mining
high | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: 5.1.2(vi) and 5.1.3(i) forbid using HealthKit, ClassKit, depth and facial data for marketing, advertising or data mining.
Checks:
  - Trace health and depth data to any analytics, ad or third-party endpoint.
Mode: ai-assisted. Look in: **/*.swift | **/*.dart | **/*.kt | **/*health* | **/*HealthKit* | **/*HKHealth* | pubspec.yaml | ios/Runner/*.entitlements
FAIL when:
  - Health values sent to an analytics or ad SDK.
  - Health data used to build marketing segments.
PASS/ACCEPT when:
  - Health data used only for the app's function.
  - Health data kept on device for the user's own tracking view.
Exceptions:
  - Health management or permitted research uses with consent.
Full procedure and acceptance criteria: `qualityguard rules explain APL-PRV-020`

## APL-PRV-021 HealthKit writes accurate and no health info in iCloud
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: 5.1.3(ii) bans writing false or inaccurate data into HealthKit and storing personal health information in iCloud.
Checks:
  - Review HealthKit write calls for derived or mock values and CloudKit or iCloud storage of health fields.
Mode: ai-assisted. Look in: **/*.swift | **/*.dart | **/*.kt | **/*HealthKit* | **/*HKHealthStore* | **/*cloudkit* | **/*iCloud* | **/*ubiquitous* | ios/Runner/Info.plist
FAIL when:
  - Health values stored in iCloud or NSUbiquitousKeyValueStore.
  - Synthetic health values written to HealthKit.
PASS/ACCEPT when:
  - Only accurate values written, and no health data in iCloud.
  - Writes of user-entered or device-measured values only.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-PRV-021`

## APL-PRV-022 Location used only where relevant, with consent and explanation
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp, locationData
Intent: 5.1.5 permits location only when directly relevant and requires notice and consent plus an in-app purpose explanation.
Checks:
  - Check each location API call against a feature and its prompt wording; ensure no location use for emergency services or autonomous vehicle control.
Mode: ai-assisted. Look in: ios/Runner/Info.plist | **/*.swift | **/*.dart | **/*.kt | **/*location* | **/*geolocator* | ios/Podfile.lock | pubspec.yaml
FAIL when:
  - Always authorization requested for a feature that only needs foreground use.
  - Location used with no feature needing it.
PASS/ACCEPT when:
  - Location requested with the minimal authorization and usage text that explains the feature.
  - Always authorization for a feature that tracks a route in the background, with its usage text.
Exceptions:
  - Small devices such as lightweight drones, toys or remote car alarms per 5.1.5.
Full procedure and acceptance criteria: `qualityguard rules explain APL-PRV-022`

## APL-PRV-023 User information protected with appropriate security
high | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: Guideline 1.6 requires appropriate security to prevent unauthorized use, disclosure or access to user information.
Checks:
  - Look for cleartext transport of user data, plaintext credential storage and hardcoded secrets; note this is not a full security audit.
Mode: ai-assisted. Look in: **/*.swift | **/*.dart | **/*.kt | ios/Runner/Info.plist | **/*.plist | **/*secret* | **/*token* | lib/**/*.dart | **/*config*
FAIL when:
  - Tokens or passwords in NSUserDefaults or plain preferences.
  - NSAllowsArbitraryLoads enabled for production endpoints.
  - Private keys or privileged secrets in source.
PASS/ACCEPT when:
  - Credentials in secure storage, TLS for all endpoints, and no secrets in source or logs.
  - Public client identifiers that are meant to ship in the app.
  - Tokens kept in Keychain or flutter_secure_storage.
Exceptions:
  - Public, non-sensitive data.
Full procedure and acceptance criteria: `qualityguard rules explain APL-PRV-023`

## APL-PRV-027 Children's data handled under COPPA, GDPR and similar laws
critical | conditional | fix risk moderate | autofix none | requires: mobileApp
Intent: 5.1.4 requires care with children's data and legal compliance, and limits birthdate and parental-contact requests.
Checks:
  - Review data collection in the child-directed experience and legal basis; legal compliance is a human and counsel determination.
Mode: manual. Look in: No reliable source signal; applicability and legal basis are decided by a human. Triage: analytics and ad SDKs, account creation for under-13 users.
FAIL when:
  - Children's data collected without a documented legal review.
PASS/ACCEPT when:
  - Documented legal review of children's data handling exists for the release.
  - Children's data handling reviewed and approved by counsel, with the decision recorded.
Human evidence needed: A signed legal review record (owner, date, scope) for children's data handling for this app. This is a legal determination; no automation.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-PRV-027`

## APL-KID-001 Kids Category apps gate links, purchases and third-party data
critical | conditional | fix risk moderate | autofix none | requires: mobileApp | confirm: App is in the Kids Category in App Store Connect
Intent: Guideline 1.3 requires parental gates for outbound links and purchases and prohibits sending identifiable data to third parties.
Checks:
  - Locate external links and purchase entry points and confirm a parental gate.
  - Detect third-party analytics or ad SDKs; category enrollment is an App Store Connect setting.
Mode: ai-assisted. Look in: pubspec.yaml | ios/Podfile.lock | Package.resolved | **/*.swift | **/*.dart | **/*analytics* | **/*ads* | **/*webview* | **/*purchase*
FAIL when:
  - Third-party advertising or behavioral tracking SDK in a Kids app.
  - External link or purchase with no parental gate.
PASS/ACCEPT when:
  - No ads or tracking SDKs, and links and purchases gated.
  - Analytics SDK configured to collect no personal data, documented and approved for children.
  - Links gated behind a parental gate.
Human evidence needed: App Store Connect Kids Category selection and the age-band answers for the app record: screenshot of the category setting. A human checks this; automation of Apple sites is not allowed.
Exceptions:
  - Limited exceptions listed in 1.3, such as contextual ads with human review.
Full procedure and acceptance criteria: `qualityguard rules explain APL-KID-001`
