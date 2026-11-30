# apple-app-review-readiness: rule instructions

Generated from the rule registry. Do not edit by hand.

## APL-MET-001 Submission is final with working URLs and no placeholder text
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: 2.1(a) requires final versions with complete metadata and functional URLs; placeholders and empty sites are rejected.
Checks:
  - Search release strings and config for placeholder text and non-production URLs.
  - Confirm each user-reachable URL is a production host.
  - The final submission state (no unfinished metadata) must be confirmed by a human in App Store Connect (see manualEvidence).
Mode: ai-assisted. Look in: **/*.arb | **/*.strings | **/*.stringsdict | lib/**/*.dart | **/*.swift | **/*.json | ios/Runner/Info.plist
FAIL when:
  - Visible placeholder text or lorem ipsum in release strings.
  - Production build pointing to a localhost or example URL.
PASS/ACCEPT when:
  - No visible placeholders and all user-reachable URLs point to production hosts.
  - Placeholder markers in test fixtures, mocks or dev-only build flavors excluded from release builds.
Human evidence needed: App Store Connect version page: a human confirms no metadata field holds placeholder text and that the submission is final. Screenshot of the version page with the check date. Do not automate App Store Connect.
Exceptions:
  - None.
  - Reserved placeholder domains (example.com, example.test) inside sample or fixture content when the real listing metadata is supplied in the console
Full procedure and acceptance criteria: `qualityguard rules explain APL-MET-001`

## APL-MET-002 Reviewer has demo account and live backend
high | mandatory | fix risk moderate | autofix none | requires: mobileApp, userAuthentication
Intent: 2.1(a) requires demo account info and a running back end for review.
Checks:
  - Confirm review notes contain working credentials and the production-like backend is up during review.
Mode: manual. Look in: No source evidence for reviewer credentials; triage only: login screens in lib/**, **/*Login*.swift, auth config in the backend.
FAIL when:
  - Review credentials missing, expired, or not working against the live backend.
PASS/ACCEPT when:
  - Working demo credentials on the live backend are entered in the review information.
  - Sign in with Apple or another provider where review access is granted by a reviewer-only flow documented in the review notes.
Human evidence needed: App Store Connect review information for the version: the demo login fields filled in, plus a dated check from a clean device that the demo login works on the live backend. Performed by a human; do not automate App Store Connect.
Exceptions:
  - Built-in demo mode with prior Apple approval.
Full procedure and acceptance criteria: `qualityguard rules explain APL-MET-002`

## APL-MET-003 Support URL and contact info let users reach the developer
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: 1.5 requires an easy way to contact the developer in the app and Support URL.
Checks:
  - Find an in-app contact route; verify the Support URL manually.
Mode: ai-assisted. Look in: lib/**/*.dart | **/*.swift | **/*.arb | **/*.strings | **/*settings* | **/*about* | **/*support* | **/*contact*
FAIL when:
  - No reachable contact or support channel anywhere in the app.
  - Contact target is a placeholder address.
PASS/ACCEPT when:
  - A reachable, working support channel in the app.
  - Contact through an in-app feedback form that delivers to a monitored inbox.
Human evidence needed: App Store Connect Support URL and contact details for the app record: screenshot of the saved URL, and confirmation that it loads. A human performs this check.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-MET-003`

## APL-MET-004 Notes for Review describe new features specifically
low | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: 2.3.1(a) says new features must be described specifically in Notes for Review.
Checks:
  - Read the submission notes for specific feature descriptions.
Mode: manual. Look in: No source evidence; Notes for Review is entered in App Store Connect. Triage: CHANGELOG.md, release notes, git tags, feature flags.
FAIL when:
  - Notes generic or missing new features that are present in the build.
PASS/ACCEPT when:
  - Notes name each new feature with its location in the app.
  - Notes that list new features with the screen path to reach each one.
Human evidence needed: The Notes for Review text in App Store Connect for this version, with the feature list it was checked against. A human writes and checks it.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-MET-004`

## APL-MET-005 Screenshots show the app in use
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: 2.3.3 requires screenshots to show the app in use, not merely title art, login page or splash screen.
Checks:
  - Review each screenshot set.
Mode: manual. Look in: No source evidence; screenshots are uploaded in App Store Connect. Triage: fastlane/screenshots, screenshot tests, integration_test goldens.
FAIL when:
  - Screenshots that do not show the app UI or do not match the current version.
PASS/ACCEPT when:
  - Every uploaded screenshot shows the current app UI.
  - Screenshots captured from the app with marketing frames added around them.
Human evidence needed: App Store Connect screenshot set for each required device size: a list of the uploaded images and a human's check that each shows the current app UI.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-MET-005`

## APL-MET-006 App previews use screen captures of the app itself
low | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: 2.3.4 limits previews to video screen captures of the app, optionally with narration or overlays.
Checks:
  - Review preview videos.
Mode: manual. Look in: No source evidence; app previews are uploaded in App Store Connect.
FAIL when:
  - Preview contains footage that is not captured from the app.
PASS/ACCEPT when:
  - Preview content is captured from the app and matches the current version.
  - Previews recorded from the app with an overlay of text or captions.
Human evidence needed: App Store Connect app preview videos for the version: list of uploaded videos and a human's check of the source of each recording.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-MET-006`

## APL-MET-007 Age rating questions answered honestly
high | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: 2.3.6 requires honest age rating answers.
Checks:
  - Compare rating answers with in-app content such as UGC, violence and gambling. Answers live in App Store Connect.
Mode: manual. Look in: No source evidence; the rating is answered in App Store Connect. Triage: features that imply content (user-generated content, web views, purchases, location, gambling-like features).
FAIL when:
  - Answers that conflict with features visible in the build.
PASS/ACCEPT when:
  - Answers consistent with the feature list.
  - Answers that match the feature list, with a documented reason for each.
Human evidence needed: App Store Connect age rating answers for the app: screenshot of the answers, the feature list they were checked against, and the resulting rating. A human does this by hand.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-MET-007`

## APL-MET-008 App name within 30 characters with accurate keywords
low | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: 2.3.7 limits names to 30 characters and prohibits trademarks, popular app names and price terms in metadata.
Checks:
  - Review name, subtitle and keywords.
Mode: manual. Look in: No source evidence for the store name field; triage: CFBundleDisplayName and CFBundleName in ios/Runner/Info.plist, app name in pubspec.yaml.
FAIL when:
  - Name or subtitle over 30 characters.
  - Keywords that do not describe the app.
PASS/ACCEPT when:
  - Name within 30 characters and keywords accurate.
  - A brand name within 30 characters with accurate, non-repetitive keywords.
Human evidence needed: App Store Connect app name, subtitle and keyword fields for the version: the saved values with character counts. A human checks and records them.
Exceptions:
  - Names where you own the trademark.
Full procedure and acceptance criteria: `qualityguard rules explain APL-MET-008`

## APL-MET-009 For Kids terms reserved for the Kids Category
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: 2.3.8 requires metadata to meet a 4+ standard and reserves For Kids and For Children for the Kids Category.
Checks:
  - Search metadata for reserved terms and mature references.
Mode: manual. Look in: No source evidence; metadata is in App Store Connect. Triage: description and keyword strings in fastlane/metadata or store listing files, and 'kids' or 'children' strings in the app.
FAIL when:
  - 'For Kids' or equivalent terms in metadata for an app outside the Kids Category.
PASS/ACCEPT when:
  - No reserved terms in metadata outside the Kids Category, or the app is in the Kids Category.
  - Children mentioned in neutral, non-promotional copy for an app not in the Kids Category.
Human evidence needed: App Store Connect description, keyword and category fields for the version: the saved values and the Kids Category setting. A human checks them.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-MET-009`

## APL-MET-010 Metadata excludes other mobile platforms and marketplaces
low | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: 2.3.10 forbids names, icons or imagery of other mobile platforms or alternative marketplaces in metadata or the app.
Checks:
  - Check screenshots and descriptions for third-platform branding and in-app references.
Mode: manual. Look in: No source evidence; triage: description and promo text in fastlane/metadata or store listing files, and strings mentioning other platforms.
FAIL when:
  - Metadata mentions Google Play or another marketplace.
PASS/ACCEPT when:
  - No other platform or marketplace named in the metadata.
  - Generic references to 'mobile' with no platform or store names.
Human evidence needed: App Store Connect description, promotional text and keywords for the version: saved values checked by a human for other platform or marketplace names.
Exceptions:
  - Approved interactive functionality.
Full procedure and acceptance criteria: `qualityguard rules explain APL-MET-010`

## APL-MET-011 What's New describes significant changes
low | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: 2.3.12 requires release notes to describe significant changes.
Checks:
  - Review release notes for significant releases.
Mode: manual. Look in: No source evidence; What's New text is entered in App Store Connect. Triage: CHANGELOG.md, git log between tags.
FAIL when:
  - Generic What's New text for a version with significant feature changes.
PASS/ACCEPT when:
  - What's New describes the significant changes.
  - Short What's New that names the significant changes.
Human evidence needed: App Store Connect What's New text for the version, with the changelog entries it was checked against. A human writes and checks it.
Exceptions:
  - Bug fix and performance updates may use generic text.
Full procedure and acceptance criteria: `qualityguard rules explain APL-MET-011`

## APL-MET-012 Rights secured for materials and fictional account data used
high | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: 2.3.9 and 5.2.1 require rights to all materials and fictional rather than real personal data in screenshots.
Checks:
  - Review asset licenses, fonts, music, images and screenshot data.
Mode: manual. Look in: No source evidence; rights are a human and legal question. Triage: third-party assets in assets/**, fonts, images, sample or demo data files, placeholder names and emails in fixtures.
FAIL when:
  - Shipped asset with no license record.
  - Demo account data that uses real people's names or contact details.
PASS/ACCEPT when:
  - Each third-party item has a recorded license and fictional data is clearly fictional.
  - Assets under a license that allows commercial distribution, with the license file kept in the repository.
Human evidence needed: A license register for the third-party assets and the fictional account data, signed off by a human, linked to the release ticket.
Exceptions:
  - Public-domain material.
Full procedure and acceptance criteria: `qualityguard rules explain APL-MET-012`

## APL-MET-013 No implication of Apple endorsement
low | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: 5.2.4(a) says not to imply Apple is a source, supplier or endorser of quality.
Checks:
  - Search copy and graphics for endorsement claims.
Mode: ai-assisted. Look in: lib/**/*.dart | **/*.swift | **/*.arb | **/*.strings | assets/** | ios/Runner/Assets.xcassets/**
FAIL when:
  - In-app or asset text implying Apple endorsement or partnership.
  - Apple logo used as the app's branding.
PASS/ACCEPT when:
  - No endorsement claims or unauthorized Apple marks found.
  - Sign in with Apple button used as provided.
  - Factual compatibility text such as 'works with iPhone' that does not imply endorsement.
Human evidence needed: App Store Connect description and screenshots for the version: a human checks the text and images for implied Apple endorsement.
Exceptions:
  - Factual platform statements.
Full procedure and acceptance criteria: `qualityguard rules explain APL-MET-013`

## APL-TEC-020 Not a beta or demo distributed through the App Store
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: 2.2 says demos, betas and trials belong in TestFlight, not the App Store.
Checks:
  - Review release channel and labels.
Mode: manual. Look in: Triage only: version strings containing beta, alpha, demo, sample, or preview in pubspec.yaml, Info.plist, and build flavors.
FAIL when:
  - Build labeled beta or demo submitted to the store.
  - Listing describes a trial or preview build.
PASS/ACCEPT when:
  - Production build with a full listing.
  - Production release marked with a version number and no beta label.
Human evidence needed: The submitted build's version and flavor, plus the App Store Connect version page with a human check that it is a production release (not beta or demo). Do not automate App Store Connect.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-TEC-020`
