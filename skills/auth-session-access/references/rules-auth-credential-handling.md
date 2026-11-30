# auth-credential-handling: rule instructions

Generated from the rule registry. Do not edit by hand.

## AUT-BIO-001 Local app lock does not replace server authentication
low | recommendation | fix risk low | autofix none | requires: none | confirm: App unlocks locally with biometrics or a PIN
Intent: Biometric or PIN gates protect device use but not server access.
Checks:
  - Check server still requires valid tokens independent of local unlock
Mode: ai-assisted. Look in: Local auth APIs: LocalAuthentication, LAContext, BiometricPrompt, local_auth, biometric_storage, Keychain access control, KeyStore setUserAuthenticationRequired | Token reads after unlock: secureStorage.read, getToken, Keychain query, EncryptedSharedPreferences
FAIL when:
  - Local lock is the only check and the server accepts a stored token that never expires
  - Biometric result stored as a boolean flag with no key binding
PASS/ACCEPT when:
  - Server session enforced independently of the local unlock
  - Unlock bound to keystore or keychain access control
  - Keychain or KeyStore key that requires biometric auth to use, combined with server-side session checks
  - Offline-only app with no server data access
Runtime check: Clear the local unlock state, then call a protected API with the stored token; expect the server to decide access, not the local lock.
Exceptions:
  - Offline-only apps
Full procedure and acceptance criteria: `qualityguard rules explain AUT-BIO-001`

## AUT-MFA-001 MFA offered for sensitive accounts
low | recommendation | fix risk moderate | autofix none | requires: userAuthentication
Intent: Second factors defeat most password-based takeovers.
Checks:
  - Check availability of TOTP, passkeys, or WebAuthn
  - Require for admins
Mode: ai-assisted. Look in: Second-factor enrolment: totp, otplib, pyotp, speakeasy, webauthn, passkey, PublicKeyCredential, navigator.credentials, FIDO2, mfa_enabled | Role checks that require a second factor: requireMfa, mfa_required, admin login path
FAIL when:
  - No second-factor option anywhere in the login flow
  - Privileged roles can sign in without a second factor
PASS/ACCEPT when:
  - MFA available and enforced for privileged roles
  - Recovery codes hashed and single-use
  - MFA delegated to an identity provider with an enforced policy
  - Passkey as the second factor alongside a password
Exceptions:
  - Low-risk consumer apps without sensitive data
Full procedure and acceptance criteria: `qualityguard rules explain AUT-MFA-001`

## AUT-MFA-002 MFA enrollment and recovery cannot bypass factors
high | conditional | fix risk moderate | autofix none | requires: userAuthentication | confirm: Project implements multi-factor authentication
Intent: Weak recovery or fallback undermines MFA.
Checks:
  - Review SMS fallback, recovery codes, and factor reset flows
Mode: ai-assisted. Look in: Recovery and fallback paths: recovery code, backup code, sendSms fallback, forgot mfa, reset_mfa, disable_mfa, removeFactor | Factor change endpoints: addFactor, changePhone, updateMfa, enrollFactor, factor reset
FAIL when:
  - Factor reset by email link alone with no reauthentication
  - SMS fallback lets a user with TOTP enrolled skip the TOTP check
PASS/ACCEPT when:
  - Factor changes require the existing factor or reauthentication
  - Fallback path is not weaker than the primary factor
  - Recovery via single-use, hashed recovery codes
  - Factor reset requiring reauthentication plus an existing factor
Runtime check: With an MFA-enrolled test account, attempt to remove or reset the factor using only the password; expect rejection.
Exceptions:
  - Systems with no recovery by design
Full procedure and acceptance criteria: `qualityguard rules explain AUT-MFA-002`

## AUT-MFA-003 OTP codes are short-lived, single-use, and rate limited
high | conditional | fix risk moderate | autofix none | requires: userAuthentication | confirm: Project issues one-time codes for login or verification
Intent: Predictable or reusable OTPs enable takeover.
Checks:
  - Check code length, expiry, attempt limits, and invalidation
Mode: ai-assisted. Look in: OTP generation: generateOtp, otp, randomInt, secrets.randbelow, random.randint, verification_code, six-digit code helpers | OTP storage and checks: expiresAt, expires_at, attempts, maxAttempts, used_at, consumed, verifyOtp
FAIL when:
  - OTP generated with Math.random or another predictable source
  - Code remains valid after a successful use or has no expiry
PASS/ACCEPT when:
  - CSPRNG code with short expiry and single use
  - Attempt limits enforced per code
  - Provider verify service with expiry, attempt limits and single use
  - TOTP codes validated with replay protection
Runtime check: Request a code, use it once, then reuse it; expect the second use to fail. Enter wrong codes repeatedly and expect lockout or throttling.
Exceptions:
  - Provider-managed verification
Full procedure and acceptance criteria: `qualityguard rules explain AUT-MFA-003`

## AUT-MGT-001 Sensitive account changes require recent reauthentication
medium | recommendation | fix risk moderate | autofix none | requires: userAuthentication
Intent: Email, password, and payout changes after a stolen session are takeover steps.
Checks:
  - Check step-up auth for credential, email, phone, and payout changes
Mode: ai-assisted. Look in: Account change endpoints: changeEmail, updateEmail, changePassword, updatePhone, changePayout, updateBankAccount, payout_account, /account/email | Reauthentication checks: reauthenticate, recentAuth, auth_time, max_age, confirmPassword, step_up, sudo
FAIL when:
  - Email or payout change accepted with only a valid session
  - No notification to the old address after an email change
PASS/ACCEPT when:
  - Recent reauthentication required and checked server-side
  - Notification sent to the old address
  - Step-up through an identity provider with a recent auth_time check
  - Confirmation through an existing second factor
Runtime check: With a session older than the reauthentication window, change the email or payout destination without reauthenticating; expect rejection.
Exceptions:
  - Low-risk profile edits
Full procedure and acceptance criteria: `qualityguard rules explain AUT-MGT-001`

## AUT-MGT-002 Default and test accounts removed
high | conditional | fix risk moderate | autofix none | requires: userAuthentication
Intent: Default credentials are among the first things attackers try.
Checks:
  - Check seeds, fixtures, and admin bootstrap for known passwords
Mode: ai-assisted. Look in: Seed and bootstrap code: seed, seeds, fixtures, factories, bootstrap, init_admin, createAdmin, default user, admin@, test@, password literals such as 'admin' or 'password' | Environment gates: NODE_ENV, APP_ENV, ENVIRONMENT, DJANGO_DEBUG, if env !== 'production' checks
FAIL when:
  - Seed creates an admin with a fixed password not gated by environment
  - Hard-coded default credential in production configuration
PASS/ACCEPT when:
  - Production bootstrap requires unique credentials
  - Test accounts absent or environment-gated
  - Seed creates test accounts only when the environment is not production
  - Initial admin password generated per deployment or read from a secret
Exceptions:
  - Non-production environments
Full procedure and acceptance criteria: `qualityguard rules explain AUT-MGT-002`

## AUT-MLK-001 Magic links and email verification tokens are single-use
medium | conditional | fix risk moderate | autofix none | requires: userAuthentication | confirm: Project sends magic links or email verification links
Intent: Reusable login links in email can be replayed from mail logs.
Checks:
  - Check expiry, single use, and binding to requesting device
Mode: ai-assisted. Look in: Link token creation: magicLink, magic_link, signInLink, verifyEmailToken, emailVerification, createVerificationToken, sendEmailLink | Token redemption: verifyToken, consume, used_at, usedAt, expiresAt, device or user-agent binding
FAIL when:
  - Token can be redeemed more than once
  - Token has no expiry
PASS/ACCEPT when:
  - Token expires and is consumed on first use
  - Device or session binding present
  - Provider-managed passwordless flow with single-use links
  - Redemption bound to a device or session check
Runtime check: Request a magic link, redeem it once, then redeem it again; expect the second redemption to fail.
Exceptions:
  - Provider handled
Full procedure and acceptance criteria: `qualityguard rules explain AUT-MLK-001`

## AUT-PWD-001 Passwords hashed with a modern password hash
critical | conditional | fix risk high | autofix none | requires: userAuthentication | confirm: Application stores user passwords itself rather than delegating to an identity provider
Intent: Fast or unsalted hashes allow rapid cracking after a breach.
Checks:
  - Check use of Argon2id, scrypt, bcrypt, or PBKDF2 with sound parameters
  - Flag MD5, SHA1, plain SHA256
Mode: ai-assisted. Look in: Hashing calls: bcrypt, argon2, Argon2id, scrypt, PBKDF2, pbkdf2_hmac, passlib, password_hash, hashpw, BCrypt.hashpw, createHash('md5'), createHash('sha1'), createHash('sha256'), hashlib.md5, MessageDigest | Password columns: password, passwordHash, password_hash, hashed_password, reversible-encrypted password fields
FAIL when:
  - Password hashed with MD5, SHA-1 or unsalted SHA-256
  - Passwords stored with reversible encryption
PASS/ACCEPT when:
  - Adaptive salted hash with documented parameters
  - Verification uses the library's compare function
  - Argon2id, scrypt, bcrypt or PBKDF2 with documented parameters, including a framework default whose value is evidenced
  - Managed identity provider holding the credentials
Exceptions:
  - Delegated identity providers
Full procedure and acceptance criteria: `qualityguard rules explain AUT-PWD-001`

## AUT-PWD-002 Password policy follows modern guidance
medium | recommendation | fix risk moderate | autofix none | requires: userAuthentication | confirm: Users set passwords in this application
Intent: Length and breach screening beat composition rules.
Checks:
  - Check minimum length, maximum allowing long passphrases, and breached-password checks
Mode: ai-assisted. Look in: Password validators: minLength, min_length, password.length >=, validatePassword, PasswordValidator, passwordRules, zxcvbn, haveibeenpwned, pwned, breached | Signup and change-password inputs: onPaste handlers, preventDefault on paste, maxLength on password fields, autocomplete attributes
FAIL when:
  - Paste blocked on password fields
  - No breached-password screening and a short minimum length
PASS/ACCEPT when:
  - Minimum length at least 8 with paste allowed
  - Known-compromised passwords rejected
  - Length-based policy with breach screening and paste allowed
  - Identity provider policy configured and evidenced
Exceptions:
  - Provider-enforced policy
Full procedure and acceptance criteria: `qualityguard rules explain AUT-PWD-002`

## AUT-PWD-003 Password reset flow is secure
high | conditional | fix risk moderate | autofix none | requires: userAuthentication | confirm: Application implements its own password reset flow
Intent: Weak reset tokens or flows allow account takeover.
Checks:
  - Check token entropy, expiry, single use, and delivery
  - Verify reset invalidates sessions
Mode: ai-assisted. Look in: Reset flow: forgotPassword, resetPassword, password_reset, reset_token, requestPasswordReset, sendResetEmail | Token handling: randomBytes, secrets.token, uuid used as token, expiresAt, used_at, revokeAllSessions, invalidateSessions
FAIL when:
  - Reset token derived from a timestamp or time-based UUID
  - Token reusable or with no expiry
  - Existing sessions survive a successful reset
PASS/ACCEPT when:
  - Token random, short-lived, single-use and hashed at rest
  - Sessions revoked on reset
  - Provider-hosted reset flow
  - Reset token hashed at rest, short-lived and single-use
Runtime check: Request a reset, complete it, then retry the same token while holding an existing session; expect the retry to fail and the session to be revoked.
Exceptions:
  - Provider-hosted reset
Full procedure and acceptance criteria: `qualityguard rules explain AUT-PWD-003`

## AUT-PWD-004 Login and recovery do not enable account enumeration
low | recommendation | fix risk low | autofix none | requires: userAuthentication
Intent: Different messages and timings reveal which accounts exist.
Checks:
  - Compare responses for existing and nonexistent users on login, reset, signup
Mode: ai-assisted. Look in: Responses naming account state: 'user not found', 'no account', 'email already exists', 'email is registered', distinct error codes on login, reset and signup | Timing-sensitive paths: hash comparison only when the user exists, early return when the lookup misses
FAIL when:
  - Login returns 'user not found' for an unknown email
  - Reset returns 'no account with that email'
PASS/ACCEPT when:
  - Identical message for known and unknown accounts
  - Equivalent response timing
  - Generic messages on login and reset
  - Signup uniqueness reported together with rate limiting and a verification step
  - Per-IP and per-account rate limiting on login that makes enumeration by timing impractical
Runtime check: Submit login and reset requests for a known and an unknown email; compare status, body and response time.
Exceptions:
  - Signup flows where uniqueness must be reported with mitigations
Full procedure and acceptance criteria: `qualityguard rules explain AUT-PWD-004`

## AUT-PWD-005 Brute force and credential stuffing controls
high | conditional | fix risk moderate | autofix none | requires: userAuthentication
Intent: Unlimited attempts allow guessing and stuffing.
Checks:
  - Check lockout or progressive delay, CAPTCHA, and per-account and per-IP limits
Mode: ai-assisted. Look in: Rate limiting: rateLimit, express-rate-limit, throttle, RateLimiter, django-ratelimit, @Throttle, lockout, failed_login_count, loginAttempts | Bot protection: captcha, turnstile, recaptcha, hCaptcha, WAF rules on login paths
FAIL when:
  - No rate limit or lockout on login
  - Limits only per IP, so distributed guessing against one account is unlimited
PASS/ACCEPT when:
  - Per-account and per-IP limits enforced
  - Failed attempts throttled and logged
  - Progressive delay together with per-IP limits
  - WAF bot protection on the login path
Runtime check: Send 50 wrong-password login attempts for one account from one IP; expect throttling or a lockout response.
Exceptions:
  - Provider-managed login
Full procedure and acceptance criteria: `qualityguard rules explain AUT-PWD-005`
