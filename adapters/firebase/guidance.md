# Firebase guidance for QualityGuard

Verify rule functions, SDK method names and quotas against current Firebase docs before reporting. Client-side Firebase code is also checked by security rules, so a client "check" is never a security control.

## Where the code lives
- Config: `firebase.json`, `.firebaserc`, `firestore.rules`, `firestore.indexes.json`, `storage.rules`, `database.rules.json`.
- Functions: `functions/src/index.ts`, `functions/index.js`, `onCall(`, `onRequest(`, `onDocumentWritten(`, `onObjectFinalized(`, scheduler triggers.
- Admin SDK: `initializeApp(`, `getAuth()`, `getFirestore()`, `getStorage()`, `getMessaging()`.
- Client SDK: `initializeApp(` with config, `signInWithEmailAndPassword`, `onSnapshot`, `getDocs`, `uploadBytes`.
- Mobile: `firebase_auth`, `cloud_firestore`, `firebase_messaging` in Flutter; `FirebaseAuth`, `Firestore` in native apps.

## Auth
- Client sign-in issues ID tokens; server code must verify with `getAuth().verifyIdToken(token, checkRevoked)` (use `checkRevoked: true` for sensitive actions).
- Taking a `uid` from a request body or query in Cloud Functions is an impersonation finding; use `request.auth.uid` (`onCall`) or the verified token.
- `onCall` enforces App Check only when configured to (`enforceAppCheck: true`); without it App Check is not a control.
- Custom claims (`setCustomUserClaims`) are useful for roles; rules and functions must read them from the verified token, not from user-writable Firestore fields.
- Valid alternative: `allow read: if request.auth != null` for data that is genuinely readable by any signed-in user, combined with ownership checks on writes.

## Firestore security rules
- Default deny: no broad root `allow`; a `match /{document=**} { allow read, write: if false; }` fallback is the explicit form. `allow read, write: if true;` on user data is critical.
- Authorize with `request.auth.uid`, `request.resource.data` (incoming write) and `resource.data` (existing document). Updates need checks on both.
- Field restrictions: `request.resource.data.keys().hasOnly([...])` and `diff(resource.data).affectedKeys()` stop users from setting `role`, `isAdmin`, `ownerId`, `balance`.
- Cross-document checks with `get()` / `exists()` count against per-request limits; keep them bounded.
- Validate types and sizes: `request.resource.data.name is string && request.resource.data.name.size() <= 100`.
- Collection group queries need rules under `match /{path=**}/...`; check them explicitly.
- Rules are not filters: queries that could return unauthorized documents fail entirely. Client-side query filters are not authorization.

## Storage rules
- Check `request.auth`, `request.resource.size`, `request.resource.contentType`; restrict upload size and content type.
- Path ownership: `match /users/{uid}/{allPaths=**} { allow write: if request.auth.uid == uid; }`. A broad `{path=**}` with only `request.auth != null` lets any user write any path.
- Public read on user uploads is a finding when files are sensitive; signed URLs are the alternative.

## Cloud Functions
- Validate `onCall` `data` (zod, Joi or manual checks). Throw `HttpsError` codes (`invalid-argument`, `permission-denied`, `unauthenticated`, `not-found`), not raw errors.
- Triggers may run more than once: dedupe by event id or use transactions.
- Secrets: `defineSecret('NAME')` or Secret Manager; do not read keys from source or the deprecated `functions.config()`.
- Set `timeoutSeconds` and `maxInstances` on expensive or public endpoints.
- `onRequest` CORS: explicit allowlist; `origin: true` reflects any origin.
- Webhooks via `onRequest`: verify signatures over the raw body (`req.rawBody`) before processing; check timestamp tolerance.
- `onCall` has no built-in rate limiting; use App Check, per-user counters or a gateway.

## Admin SDK data access
- Admin SDK bypasses rules: every function path must enforce authorization itself. A function that takes a document id and writes without an ownership check is a finding.
- Use `db.runTransaction` for read-modify-write and `db.batch()` for grouped writes (max 500 operations per batch).
- Sequential ids and hot documents are performance concerns, not security findings.

## Messaging (FCM)
- Use `getMessaging().send(message)` or `sendEachForMulticast`. Remove stale tokens on `messaging/registration-token-not-registered`.
- Do not put secrets or sensitive personal data in notification payloads shown on lock screens.
- If topics carry private data, the server must authorize topic subscriptions.

## Client SDK notes
- Web config values (`apiKey`, `projectId`) are identifiers, not secrets; rules provide the security.
- Do not persist ID tokens manually; the SDK manages auth state.
- Service account JSON must never be in client apps or committed.

## Logging and observability
- Use `firebase-functions/logger`; do not log ID tokens or personal data.
- Crashlytics for mobile crashes; Cloud Monitoring alerts for function errors.

## Deploy and migrations
- Deploy rules and indexes in CI with `firebase deploy --only firestore:rules,storage`; review rule diffs in PRs.
- Data migrations are one-off scripts with dry-run and backup, not run on function cold start.

## Common false positives
- Emulator configuration and rule unit tests (`@firebase/rules-unit-testing`).
- `allow read: if true` on intentionally public catalog collections, when documented.
- `firebase_options.dart`, `google-services.json` and `GoogleService-Info.plist` contain client identifiers, not secrets.

## Verify against current docs
- Rule function availability and `get()` limits.
- Current `onCall` and v2 trigger signatures for the functions SDK in use.
