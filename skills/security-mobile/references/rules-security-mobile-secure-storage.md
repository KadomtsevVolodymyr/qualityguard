# security-mobile-secure-storage: rule instructions

Generated from the rule registry. Do not edit by hand.

## SEC-STO-001 Tokens stored in platform secure storage
high | conditional | fix risk moderate | autofix none | requires: mobileApp
Intent: Auth tokens on mobile must live in Keychain or Keystore-backed storage rather than readable plain storage.
Checks:
  - Check where access and refresh tokens are persisted
  - Flag SharedPreferences, UserDefaults, plain files, or unencrypted DB for tokens
Mode: ai-assisted. Look in: Android: SharedPreferences putString with token keys, DataStore, Room or SQLite tables with token columns, files in filesDir with token content | iOS: UserDefaults set for token keys, plain files in Documents, Core Data without encryption holding tokens | Flutter shared_preferences with token keys; React Native AsyncStorage holding tokens; secure wrappers such as flutter_secure_storage, EncryptedSharedPreferences, Keychain wrappers
FAIL when:
  - accessToken written to SharedPreferences or UserDefaults
  - refresh token in AsyncStorage
  - Token saved to a plain JSON file in the app documents directory
PASS/ACCEPT when:
  - Tokens written only through Keychain or Keystore-backed storage
  - No token key in plain preferences
  - flutter_secure_storage, react-native-keychain, or EncryptedSharedPreferences used for tokens
  - Tokens held only in memory and re-fetched by a secure login flow
Exceptions:
  - Short-lived in-memory-only tokens
Full procedure and acceptance criteria: `qualityguard rules explain SEC-STO-001`

## SEC-STO-002 Keychain accessibility class is appropriately restrictive
medium | conditional | fix risk moderate | autofix none | requires: mobileApp
Intent: Choose a Keychain accessibility level that prevents access while the device is locked unless background access is required.
Checks:
  - Review kSecAttrAccessible values for stored credentials
  - Flag Always variants and unneeded AfterFirstUnlock on highly sensitive items
Mode: ai-assisted. Look in: kSecAttrAccessible values in Keychain code: kSecAttrAccessibleAlways, AfterFirstUnlock, WhenUnlocked, and ThisDeviceOnly variants | Keychain wrappers and their default accessibility: KeychainSwift, SwiftKeychainWrapper, flutter_secure_storage iOS options, react-native-keychain options | Background access code paths that read Keychain while the device is locked
FAIL when:
  - kSecAttrAccessibleAlways on a token or password
  - AfterFirstUnlock on a session credential with no background reason
PASS/ACCEPT when:
  - Sensitive items use WhenUnlocked or ThisDeviceOnly
  - Background-needed items are documented
  - WhenUnlocked or WhenUnlockedThisDeviceOnly for user credentials
  - AfterFirstUnlock for an item read by background tasks, with justification
Exceptions:
  - Items required by background fetch or push handlers
Full procedure and acceptance criteria: `qualityguard rules explain SEC-STO-002`

## SEC-STO-003 Sensitive local databases are encrypted
medium | conditional | fix risk moderate | autofix none | requires: localPersistence
Intent: Local databases containing sensitive records should be encrypted so device compromise does not expose them.
Checks:
  - Identify local stores holding PII, health, financial, or message content
  - Check for encryption with keys held in secure storage
Mode: ai-assisted. Look in: Local database setup: Room, SQLite, sqflite, Drift, Realm, Core Data, SwiftData, GRDB, WatermelonDB, Hive, Isar | Encryption configuration: SQLCipher, sqlcipher_flutter_libs, Realm encryptionKey, GRDB with SQLCipher, Room with SupportSQLiteOpenHelper factory | Key generation and storage: encryption key values, Keystore or Keychain calls, hardcoded key strings
FAIL when:
  - Plain SQLite holding messages or health records
  - Encryption key string literal in source
  - Encryption key stored next to the database in plain preferences
PASS/ACCEPT when:
  - Sensitive store encrypted with a key from secure storage
  - Non-sensitive caches unencrypted and labeled as such
  - SQLCipher or Realm with a key held in Keychain or Keystore
  - Non-sensitive cache with no encryption requirement
Exceptions:
  - Data already protected by OS file protection and judged low sensitivity
Full procedure and acceptance criteria: `qualityguard rules explain SEC-STO-003`

## SEC-STO-004 Sensitive data excluded from backups
medium | conditional | fix risk moderate | autofix none | requires: localPersistence
Intent: Prevent tokens and private data from being copied into cloud or local device backups.
Checks:
  - Check Android allowBackup and backup rules and iOS file backup exclusion flags
  - Verify sensitive files are excluded
Mode: ai-assisted. Look in: Android manifest: android:allowBackup, android:fullBackupContent, android:dataExtractionRules, backup rules XML | iOS file attributes: isExcludedFromBackupKey, NSURLIsExcludedFromBackupKey, Application Support or Caches directories for sensitive files | Keychain items stored with ThisDeviceOnly accessibility, which are excluded from backup
FAIL when:
  - allowBackup true with no exclusion rules and a database containing tokens
  - Sensitive file in Documents with no backup exclusion flag
PASS/ACCEPT when:
  - Backup rules exclude token and database files
  - Credentials only in ThisDeviceOnly Keychain items
  - allowBackup=false when the app has no data worth backing up
  - Sensitive files excluded through dataExtractionRules
Exceptions:
  - Apps where backup restore of the data is intended and the data is non-sensitive
Full procedure and acceptance criteria: `qualityguard rules explain SEC-STO-004`

## SEC-STO-005 No sensitive data in external or shared storage
high | conditional | fix risk moderate | autofix none | requires: localPersistence
Intent: Files on shared storage are readable by other apps and users, so sensitive content must not be written there.
Checks:
  - Inspect writes to external storage, shared containers, and Downloads
  - Check exported file providers
Mode: ai-assisted. Look in: Android external storage: getExternalStorageDirectory, Environment.getExternalStoragePublicDirectory, MediaStore inserts with sensitive names, /sdcard paths, READ_EXTERNAL_STORAGE usage for writes | iOS shared containers: App Groups container writes, Documents exposed through file sharing (UIFileSharingEnabled, LSSupportsOpeningDocumentsInPlace) | Exported files: FileProvider paths, share sheets carrying generated PDFs or CSVs with personal data
FAIL when:
  - Token or database written to getExternalStorageDirectory
  - Personal data CSV written to Downloads without user action
PASS/ACCEPT when:
  - Sensitive files written only to app-private storage
  - Shared exports created only from explicit user action
  - Non-sensitive media saved to gallery by user action
  - Sensitive export created in app cache and shared once by user action
Exceptions:
  - User-initiated exports
Full procedure and acceptance criteria: `qualityguard rules explain SEC-STO-005`

## SEC-STO-006 Web storage not used for long-lived credentials
high | recommendation | fix risk moderate | autofix none | requires: webUi
Intent: Tokens in localStorage are readable by any injected script, so prefer HttpOnly cookies for long-lived credentials.
Checks:
  - Check localStorage and sessionStorage for refresh tokens or session IDs
  - Review XSS exposure of the app
Mode: ai-assisted. Look in: localStorage.setItem, sessionStorage.setItem, IndexedDB writes with token keys | Keys named token, refresh, jwt, session, access_token, auth, id_token | Cookie setters: document.cookie assignments and server Set-Cookie headers, to check HttpOnly and Secure flags
FAIL when:
  - refresh_token stored in localStorage
  - Session ID in sessionStorage used as the only credential
PASS/ACCEPT when:
  - Long-lived credentials only in HttpOnly Secure cookies
  - Access token kept in memory
  - Access token held in memory only with refresh via HttpOnly cookie
  - Preferences only in localStorage with no credentials
Exceptions:
  - SPAs with strict CSP and short-lived access tokens held only in memory
Full procedure and acceptance criteria: `qualityguard rules explain SEC-STO-006`

## SEC-STO-007 Clipboard and keyboard cache avoid sensitive fields
low | recommendation | fix risk low | autofix none | requires: mobileApp
Intent: Password and secret fields should not leak through clipboard history, autocorrect caches, or suggestions.
Checks:
  - Check sensitive inputs for obscureText, secure entry, and autocorrect disabling
  - Review programmatic clipboard writes of secrets
Mode: ai-assisted. Look in: Secure text fields: obscureText true in Flutter, isSecureTextEntry in iOS, inputType textPassword in Android, SecureTextField in SwiftUI | Autocorrect and suggestion flags: autocorrectionType, autocorrect false, spellCheck, inputType with TYPE_TEXT_FLAG_NO_SUGGESTIONS | Clipboard writes: UIPasteboard, ClipboardManager.setPrimaryClip, Clipboard.setData with secret values
FAIL when:
  - Password field with no secure entry flag and autocorrect enabled
  - Access token copied to the clipboard automatically
PASS/ACCEPT when:
  - Secret fields use secure entry and disable autocorrect
  - Clipboard writes of secrets only from explicit user action
  - Platform password field type that already disables suggestions
  - Clipboard write of a non-sensitive value such as a reference code the user asked to copy
Exceptions:
  - Password reveal flows initiated by user
Full procedure and acceptance criteria: `qualityguard rules explain SEC-STO-007`
