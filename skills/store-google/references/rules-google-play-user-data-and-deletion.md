# google-play-user-data-and-deletion: rule instructions

Generated from the rule registry. Do not edit by hand.

## GPL-PRV-001 Privacy policy linked in Play Console and in the app
high | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App publishes a privacy policy
Intent: The User Data policy requires linking a privacy policy in Play Console and within the app, even if no personal data is accessed.
Checks:
  - Find an in-app route to the policy.
  - Console link is manual.
Mode: ai-assisted. Look in: strings.xml, Info.plist and config files with privacy policy URLs | Settings, About, onboarding and account screens with privacy links | Intent or url_launcher calls that open the policy URL
FAIL when:
  - No in-app route to a privacy policy
  - In-app link is a placeholder or broken
PASS/ACCEPT when:
  - In-app link resolves to the policy URL and the same URL is in Play Console
  - Link from a shared About or settings module used by the app
Human evidence needed: Play Console: privacy policy URL field for the app (verify menu path). Supply the URL as saved and confirm it matches the in-app link.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-PRV-001`

## GPL-PRV-002 Privacy policy URL is public, non-geofenced, non-editable and not a PDF
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App publishes a privacy policy
Intent: The policy must be publicly accessible, non-geofenced, non-editable, named for the app or entity and not a PDF.
Checks:
  - Open the URL logged out from another region or via VPN as a human.
Mode: ai-assisted. Look in: privacy policy URL constants in code, strings.xml, Info.plist and README | Play Console privacy policy URL field (human)
FAIL when:
  - URL is a PDF or an editable document
  - URL requires login or returns an error
  - URL is blocked or geofenced when opened from another region
PASS/ACCEPT when:
  - URL loads as a public web page for everyone and names the app or developer
  - Policy hosted on a developer-controlled public web page without geofencing
Human evidence needed: Human opens the policy URL logged out, from another region or via VPN, and records the result with the date. Also confirm the URL is the one saved in Play Console (privacy policy field; verify menu path).
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-PRV-002`

## GPL-PRV-003 Privacy policy covers required content
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App publishes a privacy policy
Intent: The policy must include developer contact, data types, uses, sharing recipients, secure handling, retention and deletion.
Checks:
  - Check the policy text for each required element.
Mode: ai-assisted. Look in: privacy policy text in repository docs, legal folders or the linked URL
FAIL when:
  - Any required element is missing from the policy
PASS/ACCEPT when:
  - All required elements are stated
  - Elements stated in a linked sub-page of the policy
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-PRV-003`

## GPL-PRV-004 Prominent in-app disclosure before consent for unexpected data use
high | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App collects data outside normal user expectations, such as background or non-obvious collection
Intent: Disclosure must appear in-app during normal use, describe data, use and sharing, and precede the consent dialog or permission request.
Checks:
  - Trace the flow to background collection and confirm a disclosure screen appears before the permission request.
Mode: ai-assisted. Look in: background collection code: ACCESS_BACKGROUND_LOCATION, PACKAGE_USAGE_STATS, READ_CONTACTS, READ_CALL_LOG, AccessibilityService | requestPermissions calls and their callers | disclosure and consent screens: onboarding, consent, disclosure, dialog
FAIL when:
  - Permission request appears with no in-app disclosure first
  - Disclosure exists only in the privacy policy
PASS/ACCEPT when:
  - Disclosure screen precedes each request and describes collection, use and sharing
  - Collection within normal user expectations (source exception)
  - Disclosure in a shared onboarding module that runs before the request
Runtime check: On a fresh install, follow the flow up to the first request for non-obvious collection and confirm the disclosure text appears before the system permission dialog.
Exceptions:
  - Data collection within normal user expectations.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-PRV-004`

## GPL-PRV-005 Consent requires affirmative user action
high | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App shows a consent or disclosure dialog for data collection
Intent: Consent must be affirmative; backing out, auto-dismiss or navigating away is not consent.
Checks:
  - Test the disclosure with back, outside tap and timeout.
Mode: runtime. Look in: consent and disclosure dialogs: AlertDialog, Dialog, showDialog, BottomSheet | dismiss and cancel handlers: onBackPressed, setCancelable, setOnDismissListener, onCancel | timeouts on consent screens
FAIL when:
  - Back, outside tap or timeout starts collection
  - Dismissing the dialog is treated as consent
PASS/ACCEPT when:
  - Only an explicit accept action proceeds to collection
Runtime check: On a device or emulator, trigger the disclosure, then use system back, tap outside the dialog, and wait out any timeout; each must leave collection off. Only the accept control may start collection.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-PRV-005`

## GPL-PRV-006 Personal data transmitted with modern cryptography
high | mandatory | fix risk high | autofix none | requires: mobileApp | confirm: App transmits personal data over the network
Intent: Personal and sensitive data must be handled securely, including modern cryptography in transit such as HTTPS.
Checks:
  - Check cleartext traffic flags, network security config and http URLs.
Mode: ai-assisted. Look in: android:usesCleartextTraffic in AndroidManifest.xml | network_security_config.xml cleartext settings | http:// base URLs and endpoints in code and config | NSAllowsArbitraryLoads in Info.plist
FAIL when:
  - Personal data sent over cleartext HTTP to a production host
PASS/ACCEPT when:
  - All endpoints that carry personal data use HTTPS
  - Localhost and development hosts in debug builds (source exception)
  - Cleartext permitted only for hosts that carry no personal data
Exceptions:
  - Localhost and development hosts in debug builds.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-PRV-006`

## GPL-PRV-007 Runtime permission requested before accessing permission-gated data
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App reads data protected by Android permissions such as contacts, location, camera, microphone or media
Intent: The policy requires requesting runtime permissions before accessing data protected by Android permissions.
Checks:
  - Match each permission-gated API call with a preceding runtime request.
Mode: ai-assisted. Look in: dangerous permissions in the manifest: READ_CONTACTS, ACCESS_FINE_LOCATION, CAMERA, RECORD_AUDIO, READ_MEDIA_IMAGES | runtime request code: requestPermissions, ActivityResultContracts.RequestPermission, permission_handler | gated API calls and checkSelfPermission calls
FAIL when:
  - Gated call runs before a grant or without a grant check
PASS/ACCEPT when:
  - Each gated call follows a runtime request and a grant check
  - Install-time normal permissions (source exception)
  - Request made in a shared helper that the call path goes through (verify the helper is on the path)
Exceptions:
  - Install-time normal permissions.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-PRV-007`

## GPL-PRV-008 Personal and sensitive data not sold
critical | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App collects personal or sensitive user data
Intent: Personal and sensitive user data may not be sold; user-initiated transfers do not count as sale.
Checks:
  - Review data partner agreements and SDK terms; code alone cannot show commercial arrangements.
Mode: manual. Look in: SDK dependencies that receive personal data: ads, analytics, attribution | data sharing or partner integration code
FAIL when:
  - Personal data exchanged with a partner for money or other value
PASS/ACCEPT when:
  - No sale of personal or sensitive data is found in the agreements or SDK terms
  - User-initiated transfers (source exception)
Human evidence needed: Data partner agreements and SDK terms held by the developer, plus the developer's written statement on whether any personal or sensitive data is sold. Code cannot show commercial arrangements.
Exceptions:
  - User-initiated transfers.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-PRV-008`

## GPL-PRV-009 Persistent device identifiers not linked to personal data
high | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App reads device identifiers
Intent: Persistent identifiers such as IMEI, IMSI and SIM serial must not be linked to personal data or resettable identifiers.
Checks:
  - Find reads of persistent identifiers and their joins.
Mode: ai-assisted. Look in: getImei, getDeviceId, getImeiOrMeid | getSubscriberId (IMSI), getSimSerialNumber | Build.SERIAL, getSerial, getMacAddress
FAIL when:
  - Persistent identifier linked to personal data or resettable identifiers
PASS/ACCEPT when:
  - No link between persistent identifiers and personal or resettable data, or an exception applies
  - Hash used only for local debugging (source false-positive indicator)
  - Telephony tied to SIM identity (source exception)
  - Enterprise device owner mode with disclosure (source exception)
Exceptions:
  - Telephony tied to SIM identity and enterprise device owner mode with disclosure.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-PRV-009`

## GPL-PRV-010 SDK compliance evidence available on request
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App bundles third-party SDKs that collect data by default
Intent: SDKs that collect data by default must be provable compliant within 2 weeks of a Play request.
Checks:
  - Confirm a process exists to obtain SDK vendor evidence.
Mode: manual. Look in: SDK list from build.gradle, build.gradle.kts, pubspec.yaml and Podfile
FAIL when:
  - No process exists to obtain compliance evidence from a collecting SDK vendor
PASS/ACCEPT when:
  - Documented process covers each collecting SDK
  - SDKs that collect nothing (source exception)
Human evidence needed: Developer's internal SDK compliance process document, the owner, and the vendor contact or evidence location for each collecting SDK. The response window stated in the rule was not checked against the current policy text in this audit.
Exceptions:
  - SDKs that collect nothing.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-PRV-010`

## GPL-PRV-011 App Set ID used only for essential purposes
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App reads the App Set ID
Intent: App Set ID is limited to analytics and fraud prevention and may not feed ad personalisation or be joined to the advertising ID.
Checks:
  - Find App Set ID reads and their consumers.
Mode: ai-assisted. Look in: AppSetIdClient, getAppSetIdInfo, appSetId | consumers of the App Set ID: analytics, fraud, ad SDK configuration
FAIL when:
  - App Set ID used for ad personalization or joined with the advertising ID
PASS/ACCEPT when:
  - App Set ID used only for analytics or fraud prevention
  - SDK that reads the App Set ID for fraud prevention only
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-PRV-011`

## GPL-PRV-012 Financial and government ID data not exposed publicly
critical | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App handles financial or government ID numbers
Intent: The policy forbids publicly disclosing financial or payment information or government ID numbers.
Checks:
  - Look for logging, sharing and public endpoints exposing such fields.
Mode: ai-assisted. Look in: fields named card, cardNumber, iban, bank_account, ssn, passport, national_id, tax_id | log calls or print statements near those fields | public endpoints, share intents and exported content that include those fields
FAIL when:
  - Full card or government ID number written to logs, analytics or a public endpoint
  - Full number shared through a share intent or public page
PASS/ACCEPT when:
  - No public disclosure, or only masked values are exposed
  - Masked values such as the last four digits
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-PRV-012`

## GPL-PRV-013 EU, UK and Swiss personal data frameworks honored
medium | conditional | fix risk moderate | autofix none | requires: mobileApp | confirm: App processes personal data of users in the EU, UK or Switzerland
Intent: Apps handling EU, UK or Swiss personal data must comply with applicable laws and transfer-mechanism protections.
Checks:
  - Counsel review of legal bases and transfer mechanism; not verifiable from code.
Mode: manual. Look in: none in source; analytics or backend region settings may indicate EU, UK or Swiss processing
FAIL when:
  - EU, UK or Swiss personal data is processed with no recorded legal review
PASS/ACCEPT when:
  - A recorded legal review covers the processing and its transfer mechanism
  - Apps with no such users or processing
Human evidence needed: Developer's legal review record for EU, UK and Swiss personal data processing, including the transfer mechanism and the review date. The framework text was not read for this audit; the reviewer must check its current wording.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-PRV-013`

## GPL-ACD-001 In-app account deletion offered
critical | mandatory | fix risk high | autofix none | requires: mobileApp, userAuthentication | confirm: App offers account creation or sign-up
Intent: Apps that offer account creation must provide an in-app way to delete the account and associated data.
Checks:
  - Find a prominent deletion option in account settings that starts deletion, not deactivation.
Mode: ai-assisted. Look in: **/AndroidManifest.xml | **/*.{kt,java,dart,ts,tsx} | settings, profile or account screens and routes | identifiers: deleteAccount, delete_account, DeleteAccount, removeAccount, DELETE /account
FAIL when:
  - No control in the signed-in app starts account deletion
  - The only option is deactivate, disable or freeze
PASS/ACCEPT when:
  - A visible settings control starts deletion and calls a delete or purge endpoint or wipes local account data
  - Deletion control inside a settings screen that calls a backend delete endpoint
  - Deletion completed through a native confirmation dialog after the user taps the delete control
Runtime check: Sign in with a disposable test account, open settings, start account deletion, confirm it, then verify sign-in with the same credentials fails.
Exceptions:
  - Permanently private and enterprise device management apps; offline-only accounts; regulated industries may need extra steps.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-ACD-001`

## GPL-ACD-002 Web link for deletion requests
high | mandatory | fix risk moderate | autofix none | requires: mobileApp, userAuthentication | confirm: App offers account creation or sign-up; A deletion web page exists or is planned
Intent: Apps must also provide a web link where users can request deletion without reinstalling the app.
Checks:
  - Open the URL; confirm it loads, names the app or developer as on Google Play and features the deletion path. Console entry is manual.
Mode: manual. Look in: strings.xml, Info.plist, README and privacy policy files for a deletion URL | Play Console account deletion web link field
FAIL when:
  - No deletion URL exists in the repository or the Play Console entry
  - URL returns an error, requires login, or does not mention the app or developer
PASS/ACCEPT when:
  - URL loads logged out, names the app or developer, and offers deletion; the Play Console field holds the same URL
  - Deletion URL that is a sub-page of the developer site and reachable without login
Human evidence needed: Play Console: the account deletion web link entered for the app (locate the account deletion setting under App content; record the exact menu path as seen). Supply the URL string, a screenshot of the saved field, and the date the URL was opened logged out.
Exceptions:
  - Exempt app types listed in the source.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-ACD-002`

## GPL-ACD-003 Deactivation is not presented as deletion
high | mandatory | fix risk high | autofix none | requires: mobileApp, userAuthentication | confirm: App offers account creation or sign-up
Intent: Temporary deactivation, disabling or freezing does not qualify as account deletion.
Checks:
  - Inspect the backend call behind the delete action to confirm data removal.
Mode: ai-assisted. Look in: delete-account handlers in app and backend | identifiers: deactivate, disable, freeze, soft_delete, is_deleted, deleted_at, deactivated | scheduled purge or cleanup jobs | DELETE routes for accounts
FAIL when:
  - Delete action only sets a deactivated, disabled or frozen flag
  - Soft-deleted data is never purged
PASS/ACCEPT when:
  - Delete action removes or irreversibly purges account data, or a purge job removes soft-deleted accounts
  - Soft delete followed by a documented scheduled purge of account data
  - Hard delete of user rows with cascading removal of related records
Runtime check: After deletion, query the backend or database for the test account's personal records and confirm they are removed or purged.
Exceptions:
  - Legally required retention.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-ACD-003`

## GPL-ACD-004 Retained data disclosed in privacy policy
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp, userAuthentication | confirm: Data is retained after account deletion for security, fraud or legal reasons; Privacy policy text is readable from the repository or known URL
Intent: Data retained for security, fraud or regulatory reasons must be clearly disclosed, e.g. in the privacy policy.
Checks:
  - Compare retention in code or jobs with policy text.
Mode: ai-assisted. Look in: retention or archive jobs and config | identifiers: retain, retention, archive, audit_log, fraud, blocklist, legal_hold | privacy policy text in repo docs or linked URL
FAIL when:
  - Data is retained after deletion and the privacy policy is silent about it
PASS/ACCEPT when:
  - Each retained category appears in the privacy policy with its purpose
  - Retention for legal obligation or abuse prevention that the policy describes
Human evidence needed: If the privacy policy is only published at a URL, the developer supplies its text or confirms the retention wording on the live page.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-ACD-004`

## GPL-ACD-005 Deletion cascades to service providers
medium | mandatory | fix risk high | autofix none | requires: mobileApp, userAuthentication | confirm: Third-party services receive personal data about the account
Intent: When service providers hold the data, you should delete from your own servers and request the providers to do the same.
Checks:
  - Review deletion jobs and vendor contracts.
Mode: ai-assisted. Look in: dependency files: build.gradle, pubspec.yaml, Podfile | backend integrations: analytics, crash, CRM, email, payments | deletion jobs and workers
FAIL when:
  - A service receives account data and no deletion call or documented request exists
PASS/ACCEPT when:
  - Every service that receives account data has a deletion call or documented request step
  - Service holding only anonymous data with no account identifier
  - Provider deletion request recorded in a runbook with an owner
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-ACD-005`
