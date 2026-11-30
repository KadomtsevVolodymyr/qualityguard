# google-play-data-safety: rule instructions

Generated from the rule registry. Do not edit by hand.

## GPL-DSF-001 Data safety form completed for every released track
high | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App is published to a non-internal track
Intent: All developers with apps on closed, open or production tracks must complete the Data safety form, even apps that collect no data.
Checks:
  - Confirm the form is completed and published in Play Console App content. Console state is not in source.
Mode: manual. Look in: none in source; Play Console release tracks are not in the repository
FAIL when:
  - Form missing or incomplete for a closed, open or production track
PASS/ACCEPT when:
  - Form is complete and published for every non-internal track
  - Internal-testing-only app
  - System service or private app
Human evidence needed: Play Console: App content, Data safety (verify menu path). Supply the release tracks in use, the form status for each, the last saved date, and a screenshot of the completed form.
Exceptions:
  - Internal-testing-only apps, system services and private apps.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-DSF-001`

## GPL-DSF-002 Data safety answers match actual code behaviour
high | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App sends user or device data off the device
Intent: The developer alone is responsible for complete and accurate declarations; inaccuracies can lead to enforcement.
Checks:
  - Inventory data leaving the device in first-party code and compare with declared data types.
  - The submitted form itself is manual; this rule supplies the code-derived inventory.
Mode: ai-assisted. Look in: HTTP clients: Retrofit, OkHttp, HttpURLConnection, Ktor, Dio, http.post, fetch, axios | analytics and crash calls: logEvent, FirebaseAnalytics, Crashlytics, Sentry, Amplitude, Mixpanel | request body models with email, phone, location, device or account identifiers
FAIL when:
  - Data type sent off device has no matching declaration
PASS/ACCEPT when:
  - Every off-device data type maps to a declared type
  - Data processed only on the device
  - Collection behind a disabled build flavor
Human evidence needed: Play Console: Data safety declared data types (verify menu path). Supply the saved list of declared types so the code inventory can be compared. The submitted form itself is not visible from code.
Exceptions:
  - Data processed only on device.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-DSF-002`

## GPL-DSF-003 SDK data collection included in declarations
high | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App bundles third-party SDKs that transmit data
Intent: Collection includes data transmitted off device by libraries and SDKs.
Checks:
  - Review each SDK's documented data practices and map to declared types.
Mode: ai-assisted. Look in: dependencies in build.gradle and build.gradle.kts | dependencies in pubspec.yaml | Podfile and Podfile.lock | SDK init calls: Firebase, Crashlytics, ads, analytics, attribution SDKs
FAIL when:
  - Active SDK collects a data type with no matching declaration
PASS/ACCEPT when:
  - Every active SDK's collected data types are represented in the declaration
  - SDK fully disabled in release builds
  - SDK active only in debug builds
Human evidence needed: Play Console: Data safety declared types and their SDK-related answers (verify menu path). Vendor data-collection documentation for each SDK must be supplied by the developer from the vendor site.
Exceptions:
  - SDKs fully disabled.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-DSF-003`

## GPL-DSF-004 WebView-controlled data collection declared
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp, webViewContent | confirm: App loads web pages in a WebView
Intent: Declarations cover collection by webviews the app controls.
Checks:
  - Find WebView loads of your own or third-party pages that collect user data.
Mode: ai-assisted. Look in: WebView, WebViewCompat, webview_flutter, InAppWebView, WKWebView, SFSafariViewController | loadUrl, loadRequest, evaluateJavascript, addJavascriptInterface, CookieManager | URL constants that the WebView loads
FAIL when:
  - WebView loads a page that collects user data and the declaration omits it
PASS/ACCEPT when:
  - WebView-collected data is declared or the WebView only shows static public content
  - WebViews showing static public content
  - Chrome Custom Tabs (source false-positive indicator)
Human evidence needed: Play Console: declared data types (verify menu path) covering data collected in the WebViews listed by this audit.
Exceptions:
  - Webviews showing static public content.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-DSF-004`

## GPL-DSF-005 Third-party sharing declared
high | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App transfers user data to other organizations
Intent: Sharing includes transferring collected data to third parties including through SDKs or to another device app.
Checks:
  - Identify transfers and test against the listed exemptions such as service providers.
Mode: ai-assisted. Look in: outbound calls to partner or third-party hosts | SDK calls that send identifiers or events | share intents: Intent.ACTION_SEND, ShareCompat | partner or data export code
FAIL when:
  - Non-exempt transfer to a third party is not declared as sharing
PASS/ACCEPT when:
  - Each transfer is declared or matches an exemption with evidence
  - User-initiated share in which the user picks the recipient
  - Transfer to a service provider acting on the developer's behalf (confirm contractually)
Human evidence needed: Play Console: Data safety sharing answers (verify menu path). The developer confirms service-provider status from contracts; the audit cannot verify it.
Exceptions:
  - Service providers, legal obligations, user-initiated or consented disclosures, anonymised data.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-DSF-005`

## GPL-DSF-006 Per-type collection, optionality, purposes and encryption in transit declared
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App collects personal data from users
Intent: For each data type the form needs collected or shared, required or optional, purposes and whether data is encrypted in transit.
Checks:
  - Check that network traffic uses TLS and compare optional-versus-required behavior with the form.
Mode: ai-assisted. Look in: cleartext config: usesCleartextTraffic, network_security_config.xml, NSAllowsArbitraryLoads | http:// URLs in code and config | required or optional fields in forms and registration UI
FAIL when:
  - Personal data sent over http or cleartext is allowed for a production host
  - Optional field declared as required or the reverse
PASS/ACCEPT when:
  - Production traffic is TLS and per-type answers match the UI
  - Localhost or development hosts in debug builds
Human evidence needed: Play Console: Data safety per-type answers (collected or shared, required or optional, purposes, encrypted in transit) (verify menu path). Supply the saved answers.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-DSF-006`

## GPL-DSF-007 Data deletion question answered consistently
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: Users can request deletion of their data
Intent: The form asks whether users can request deletion; the indicator may be set with a request mechanism or automatic deletion within 90 days.
Checks:
  - Confirm the answer matches an implemented mechanism or retention job.
Mode: ai-assisted. Look in: delete account and delete data flows: deleteUser, delete_account, deleteAccount, DELETE routes | retention and purge jobs: retention, purge, TTL, expire, cron | support or request deletion web pages
FAIL when:
  - Form answer says deletion is available but no request path or deletion job exists
PASS/ACCEPT when:
  - Answer matches an implemented request mechanism or automatic deletion job
  - Retention for legal compliance or abuse prevention, documented in the policy (source exception)
Human evidence needed: Play Console: Data safety data deletion answers (verify menu path). Supply the saved answers on request mechanism and automatic deletion.
Exceptions:
  - Legitimate retention for legal compliance or abuse prevention.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-DSF-007`

## GPL-DSF-008 Data safety updated when data practices change
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App has shipped releases since the last Data safety update
Intent: Responses must stay accurate and complete, covering all versions distributed on Google Play.
Checks:
  - Diff dependency and manifest changes since the last declaration for new data practices.
Mode: ai-assisted. Look in: build.gradle and build.gradle.kts dependency changes | pubspec.yaml and Podfile.lock changes | AndroidManifest.xml permission changes | git history or CHANGELOG entries
FAIL when:
  - New SDK or new data collection shipped with no declaration update
PASS/ACCEPT when:
  - No new data practices since the last declaration, or the declaration was updated
  - Version-only changes with no new data practice
Human evidence needed: Play Console: the last saved date of the Data safety form (verify menu path). Supply it so the diff can be checked against it.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-DSF-008`

## GPL-DSF-009 Ephemeral-processing claims exclude ad and profile data
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App claims that data is processed ephemerally or not stored
Intent: Data used to build advertising or user profiles cannot be treated as ephemeral.
Checks:
  - Verify data marked ephemeral is not persisted or used for profiles.
Mode: ai-assisted. Look in: ephemeral, transient, in-memory, not stored, discard, deleteAfter, processed locally in code and text | storage writes for the same data: databases, files, preferences, logs, analytics events
FAIL when:
  - Data claimed as ephemeral is persisted, logged or used for ads or profiles
PASS/ACCEPT when:
  - Trace shows no persistence and no profile or ad use
  - Real-time processing whose output is discarded immediately (source false-positive indicator)
Human evidence needed: Play Console: Data safety answers for the data concerned, and the listing or policy text that makes the ephemeral claim (verify menu path).
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-DSF-009`

## GPL-DSF-010 Data safety consistent with the privacy policy
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: Privacy policy text is readable from the repository or a known URL
Intent: User Data policy requires the Data safety section to be consistent with the privacy policy.
Checks:
  - Compare policy statements with the declared data types.
Mode: ai-assisted. Look in: privacy policy files in the repository: PRIVACY, privacy_policy, docs/privacy, legal folders | privacy policy URL in strings.xml, Info.plist or app settings
FAIL when:
  - Policy says data is not collected or not shared while the form declares it, or the reverse
PASS/ACCEPT when:
  - Policy and declared types agree
  - Policy that gives extra context beyond the form's categories
Human evidence needed: Play Console: Data safety declared types and the privacy policy URL field (verify menu path). If the policy is only at a public URL, the human supplies its text.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-DSF-010`
