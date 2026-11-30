# privacy-data-minimization: rule instructions

Generated from the rule registry. Do not edit by hand.

## PRV-MIN-001 Collect only data that is necessary
medium | conditional | fix risk moderate | autofix none | requires: none | confirm: App collects personal data from users
Intent: Data minimisation limits harm and compliance burden.
Checks:
  - Compare each collected field to a documented purpose
  - Flag unused profile fields
Mode: ai-assisted. Look in: Signup and profile forms: TextFormField, TextField, <input name=, Form(, register, signup, profile, onboarding | Data models and schema: User model, User class, users table, profile columns, Pydantic or serializer user schemas
FAIL when:
  - Field collected at signup and never read anywhere in the codebase
  - Date of birth or government ID collected with no feature that needs it
PASS/ACCEPT when:
  - Each personal field has a traceable reader and purpose
  - Unused fields absent from forms and schema
  - Field used by a documented feature, such as a delivery address for shipping
  - Optional field clearly marked optional with its stated purpose
Exceptions:
  - Fields required by law
Full procedure and acceptance criteria: `qualityguard rules explain PRV-MIN-001`

## PRV-MIN-002 Optional personal fields are optional
low | recommendation | fix risk low | autofix none | requires: editableTextInput
Intent: Forcing optional data weakens consent and trust.
Checks:
  - Check required markers on non-essential fields
Mode: ai-assisted. Look in: Form field validation: TextFormField with validator, required:, <input required, isRequired, yup .required(), zod .min(1), Validator annotations | Profile, signup and checkout forms under screens, pages or views folders
FAIL when:
  - Non-essential profile field is required by validation and blocks submission
  - Submit button disabled until an optional field is filled
PASS/ACCEPT when:
  - Non-essential fields can be skipped
  - Required markers only on essential fields
  - Required fields limited to those the service needs
  - Optional fields with a documented business justification
Runtime check: Submit each personal-data form with only the non-essential fields left empty; confirm submission succeeds.
Exceptions:
  - Fields needed for delivery or legal duties
Full procedure and acceptance criteria: `qualityguard rules explain PRV-MIN-002`

## PRV-MIN-003 API responses and analytics exclude unnecessary PII
medium | conditional | fix risk moderate | autofix none | requires: none | confirm: App or backend sends user data to analytics, advertising or support processors
Intent: Sharing identifiers with processors beyond need expands exposure.
Checks:
  - Review payloads to analytics, ads, and support tools for direct identifiers
  - Check hashing or pseudonymization
Mode: ai-assisted. Look in: Analytics and ads calls: logEvent, track(, identify(, setUserProperties, fbq, gtag, Mixpanel.track, Amplitude.identify, posthog.capture | Support tool identity calls: Intercom, Zendesk, Crisp, HubSpot identify or setUser
FAIL when:
  - Email or phone sent as analytics event properties
  - Full user profile object posted to an ads or support SDK
PASS/ACCEPT when:
  - Only needed attributes are sent
  - Direct identifiers replaced by pseudonymous IDs
  - Pseudonymous user ID sent instead of email
  - Hashed identifier with a documented purpose
Runtime check: Use a test account with a known email and phone, perform core actions, and inspect outgoing analytics and support requests for those values.
Exceptions:
  - Processors contractually needed to receive it
Full procedure and acceptance criteria: `qualityguard rules explain PRV-MIN-003`

## PRV-MIN-004 Precise location and sensitive categories only when needed
high | conditional | fix risk moderate | autofix none | requires: locationData
Intent: Precise location, health, and biometric data carry elevated risk.
Checks:
  - Check permission granularity requested and collection frequency
Mode: ai-assisted. Look in: Location APIs: geolocator, Geolocator.getCurrentPosition, CLLocationManager, requestWhenInUseAuthorization, FusedLocationProvider, navigator.geolocation, desiredAccuracy, LocationAccuracy | Background location: allowsBackgroundLocationUpdates, UIBackgroundModes location, ACCESS_BACKGROUND_LOCATION, background_location
FAIL when:
  - Precise location requested for a feature that needs only city or region
  - Location collected continuously while the feature is unused, or background mode without justification
PASS/ACCEPT when:
  - Coarse accuracy for coarse-grained features
  - Collection stops when the feature is closed
  - Precise location used only during an active navigation session with documented need
  - Coarse or reduced accuracy for city-level features
Runtime check: Open and close the location feature, then confirm location updates stop and the permission request asks for the least precision the feature needs.
Exceptions:
  - Navigation features requiring precision
Full procedure and acceptance criteria: `qualityguard rules explain PRV-MIN-004`

## PRV-MIN-005 Data pseudonymized or aggregated where possible
low | recommendation | fix risk low | autofix none | requires: none | confirm: Backend stores analytics or usage data
Intent: Reducing identifiability lowers privacy risk.
Checks:
  - Check analytics pipelines for pseudonymization and aggregation
Mode: ai-assisted. Look in: Analytics storage and pipelines: events, analytics, usage, telemetry tables, warehouse, dbt models, BigQuery, Snowflake, ClickHouse | Event ingestion handlers: track, ingestEvent, analytics controller, user_id or email columns in event rows
FAIL when:
  - Analytics table stores email or name on each event row
  - Warehouse models join raw emails across event data with no stated need
PASS/ACCEPT when:
  - Events keyed by pseudonymous IDs
  - Reporting uses aggregates
  - Pseudonymous IDs in event tables with a separately access-restricted identity mapping
  - Aggregated reporting tables without user-level rows
Exceptions:
  - Operational data needing identity
Full procedure and acceptance criteria: `qualityguard rules explain PRV-MIN-005`

## PRV-MIN-006 Child data collected only with safeguards
high | conditional | fix risk moderate | autofix none | requires: none | confirm: App may be used by children
Intent: Children need stronger protections.
Checks:
  - Check age gating and disabling of ad tracking for child audiences
Mode: ai-assisted. Look in: Age gates and date of birth: birthDate, dateOfBirth, DOB, ageGate, isOver13, age_verification, minimumAge | Child-directed ad settings: tagForChildDirectedTreatment, childDirected, COPPA, ad personalisation flags, behavioural targeting toggles
FAIL when:
  - Child-directed app with personalised ads or behavioural tracking enabled
  - No age gate in an app whose content targets children
PASS/ACCEPT when:
  - Child audience flagged and behavioural advertising disabled
  - Age flow documented and consistent with code
  - App not directed at children, with an age gate and no child audience
  - Child-directed configuration that disables behavioural ads and personalised tracking
Human evidence needed: Store listing age rating, the developer's child-directed declaration, and the ad network's child-directed settings, supplied by the account owner.
Exceptions:
  - Apps not directed at children
Full procedure and acceptance criteria: `qualityguard rules explain PRV-MIN-006`
