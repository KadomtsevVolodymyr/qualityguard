# auth-session-lifecycle: rule instructions

Generated from the rule registry. Do not edit by hand.

## SES-LIF-001 Session cookies set Secure, HttpOnly, and SameSite
high | conditional | fix risk moderate | autofix none | requires: tokenSession
Intent: Cookie attributes limit theft by scripts, network sniffing, and cross-site sending.
Checks:
  - Inspect Set-Cookie attributes for session and auth cookies
  - Check __Host- prefix usage where applicable
Mode: ai-assisted. Look in: Cookie writes: res.cookie, setCookie, Set-Cookie, cookies().set, response.set_cookie, SESSION_COOKIE_*, express-session cookie options, cookie-session | Cookie attribute config: secure, httpOnly, sameSite, __Host-, __Secure-
FAIL when:
  - Session cookie set without HttpOnly
  - Auth cookie with SameSite=None and no Secure flag
PASS/ACCEPT when:
  - Auth cookies carry Secure, HttpOnly and SameSite Lax or Strict
  - __Host- prefix used where applicable
  - Framework session cookie with secure, httpOnly and sameSite set by configuration
  - Non-secret, script-readable cookies such as UI preferences
Runtime check: Log in and inspect the Set-Cookie header of the session cookie; confirm Secure, HttpOnly and SameSite are present.
Exceptions:
  - Cookies that must be script-readable and hold no secrets
Full procedure and acceptance criteria: `qualityguard rules explain SES-LIF-001`

## SES-LIF-002 Session identifiers regenerated on login and privilege change
high | conditional | fix risk moderate | autofix none | requires: tokenSession | confirm: Project uses server-side sessions rather than stateless tokens only
Intent: Reusing a pre-login session ID enables session fixation.
Checks:
  - Check the session is rotated after authentication and role elevation
Mode: ai-assisted. Look in: Session creation: session.regenerate, req.session.regenerate, login(, session.cycle_key, session_id, sessionId, express-session, Devise sign_in, Django login() | Privilege changes that touch session: setRole, elevate, sudo, promote, updateRole handlers
FAIL when:
  - Login stores the user ID into an existing session without regeneration
  - Session ID unchanged after privilege elevation
PASS/ACCEPT when:
  - New session ID issued on login
  - Old session invalidated
  - Framework login helper that rotates the session ID
  - Stateless token systems, where the rule's exception applies
Runtime check: Obtain a session cookie before login, log in, and confirm the session identifier changed and the old identifier no longer authenticates.
Exceptions:
  - Stateless token systems
Full procedure and acceptance criteria: `qualityguard rules explain SES-LIF-002`

## SES-LIF-003 Logout invalidates sessions server-side
high | conditional | fix risk moderate | autofix none | requires: tokenSession
Intent: Client-only logout leaves stolen tokens usable.
Checks:
  - Check logout revokes session or refresh token on the server
  - Verify token reuse after logout fails
Mode: ai-assisted. Look in: Logout handlers: logout, signOut, sign_out, destroySession, session.destroy, revokeToken, /logout, clearCookie | Server-side token state: refresh_token table, sessions table, denylist, blocklist, tokenVersion, token_version, revoked_at
FAIL when:
  - Logout only clears the client cookie or storage
  - Refresh token still valid after logout
PASS/ACCEPT when:
  - Server session or refresh token revoked on logout
  - Replay of a pre-logout token fails
  - Session deletion on logout
  - Denylist or token version counter checked on each request
Runtime check: Log in, capture the access and refresh tokens, log out, then replay both; expect rejection for both.
Exceptions:
  - Short-lived access tokens with documented expiry window
Full procedure and acceptance criteria: `qualityguard rules explain SES-LIF-003`

## SES-LIF-004 Access tokens are short-lived
medium | conditional | fix risk moderate | autofix none | requires: tokenSession
Intent: Short lifetimes limit abuse of leaked bearer tokens.
Checks:
  - Check access token TTL configuration
  - Review exp claims
Mode: ai-assisted. Look in: Lifetime configuration: expiresIn, accessTokenTtl, ACCESS_TOKEN_TTL, JWT_EXPIRES, access_token_lifetime, lifetime: '1d' | Issuance: jwt.sign, sign(, createToken, issueAccessToken, SignJWT setExpirationTime
FAIL when:
  - Access token with no exp claim
  - User access token lifetime of days with no justification
PASS/ACCEPT when:
  - Access token exp within minutes to one hour
  - Any longer lifetime documented with justification
  - Access token lifetime of minutes to one hour
  - Sender-constrained tokens with a documented longer lifetime
Runtime check: Issue an access token and compare its exp minus iat with the configured lifetime.
Exceptions:
  - Machine-to-machine tokens with strong binding
Full procedure and acceptance criteria: `qualityguard rules explain SES-LIF-004`

## SES-LIF-005 Refresh tokens rotated with reuse detection
high | conditional | fix risk moderate | autofix none | requires: tokenSession
Intent: Rotation limits stolen refresh token lifetime and reuse detection reveals theft.
Checks:
  - Check refresh rotation and handling of reused tokens
  - Verify family revocation
Mode: ai-assisted. Look in: Refresh handling: refreshToken, rotateRefreshToken, grant_type=refresh_token, refresh_token table, token family, family_id | Reuse handling: reuse, reused, revokeFamily, revokeAllForUser, replay detection
FAIL when:
  - Refresh returns the same refresh token every time
  - Reused refresh token accepted with no revocation
PASS/ACCEPT when:
  - Each refresh issues a new token and invalidates the old
  - Reuse triggers family revocation
  - Provider-managed rotation with reuse detection enabled
  - Sender-constrained refresh tokens
Runtime check: Refresh once to obtain a new refresh token, then present the old token again; expect rejection and revocation of the newer token.
Exceptions:
  - Sender-constrained refresh tokens
Full procedure and acceptance criteria: `qualityguard rules explain SES-LIF-005`

## SES-LIF-006 Idle and absolute session timeouts defined
medium | recommendation | fix risk moderate | autofix none | requires: tokenSession
Intent: Sessions without limits stay valid on shared or stolen devices.
Checks:
  - Check idle and absolute timeout configuration
Mode: ai-assisted. Look in: Timeout configuration: idleTimeout, inactivityTimeout, absoluteTimeout, maxAge, session_timeout, SESSION_IDLE, rolling: true | Expiry checks: lastActivity, last_seen_at, expiresAt on session rows
FAIL when:
  - Rolling renewal with no absolute limit, so the session never expires
  - Only cookie Max-Age set and the server accepts an expired session ID
PASS/ACCEPT when:
  - Idle and absolute timeouts both enforced
  - Expired session requires login
  - Idle and absolute limits enforced server-side
  - Device-bound long-lived mobile sessions under a documented policy
Runtime check: Log in, wait past the idle timeout (or use a short test value), then call a protected endpoint; expect reauthentication.
Exceptions:
  - Consumer apps with deliberate long-lived mobile sessions and device binding
Full procedure and acceptance criteria: `qualityguard rules explain SES-LIF-006`

## SES-LIF-007 JWTs fully validated
critical | conditional | fix risk high | autofix none | requires: none | confirm: Code verifies JWT signatures itself rather than through a gateway or managed provider
Intent: Skipping signature, algorithm, issuer, audience, or expiry checks permits forged tokens.
Checks:
  - Check signature verification with pinned algorithms
  - Verify iss, aud, exp, nbf checks and rejection of none
Mode: ai-assisted. Look in: Verification calls: jwt.verify, jwt.decode, jwtVerify, jwtDecode, PyJWT decode, express-jwt, passport-jwt, JWTVerifier, Nimbus JWT, JWTDecoder | Algorithm and key configuration: algorithms:, alg, none, HS256, RS256, jwks, JWKS URI, issuer:, audience:
FAIL when:
  - jwt.decode used for an authentication decision without signature verification
  - Algorithm read from the token header and accepted without an allowlist
PASS/ACCEPT when:
  - Algorithm allowlist plus issuer, audience and expiry checks enabled
  - Keys fetched from a trusted JWKS or a configured secret
  - Verification with pinned algorithms and all key claims checked by a maintained library
  - Gateway validation evidenced in configuration
Runtime check: Send a token with alg set to none, a token signed with the wrong key, and an expired token; expect rejection for all three.
Exceptions:
  - Tokens verified by a gateway whose config is evidenced
Full procedure and acceptance criteria: `qualityguard rules explain SES-LIF-007`

## SES-LIF-008 Tokens never placed in URLs
medium | conditional | fix risk moderate | autofix none | requires: tokenSession
Intent: URLs are logged, cached, and leaked via Referer.
Checks:
  - Search for access tokens, session IDs, or reset tokens in query strings
Mode: ai-assisted. Look in: URLs built with tokens: ?token=, &token=, ?access_token=, ?session=, reset?token, verify?token, /reset/${token}, redirects carrying tokens | Tokens in path segments: /reset/:token, /verify/:token, /invite/:code
FAIL when:
  - Access or session token in the query string of an ongoing API call
  - Long-lived token in a URL that is logged or sent in a Referer header
PASS/ACCEPT when:
  - Tokens travel in headers or request bodies
  - One-time URL tokens are single-use and expire quickly
  - Signed one-time verification link with short expiry and single use
  - Fragment-based flow that removes the token from the URL immediately
Runtime check: Trigger each flow that builds a URL with a token; check browser history, server access logs and any Referer sent to third-party resources.
Exceptions:
  - Signed one-time links like email verification
Full procedure and acceptance criteria: `qualityguard rules explain SES-LIF-008`

## SES-LIF-009 Session management allows device review and revocation
low | recommendation | fix risk low | autofix none | requires: tokenSession
Intent: Users need to see and revoke other sessions after compromise.
Checks:
  - Check session listing and revoke-all after password change
Mode: ai-assisted. Look in: Session listing and revocation: listSessions, activeSessions, devices, revokeSession, revokeAll, sign out other devices, sessions table with user_agent or device_id | Password change handlers: changePassword, updatePassword, resetPassword with session revocation calls
FAIL when:
  - No way to view or revoke sessions, and a password change leaves old sessions valid
  - Revocation endpoint exists but does not delete the session record
PASS/ACCEPT when:
  - Users can list and revoke devices
  - Password change revokes other sessions
  - Identity provider session management UI
  - Single-session policy enforced by the app
Runtime check: Log in on two sessions, change the password on one, and confirm the other session is rejected.
Exceptions:
  - Apps with single session policy
Full procedure and acceptance criteria: `qualityguard rules explain SES-LIF-009`

## SES-LIF-010 Token claims do not carry sensitive data
low | recommendation | fix risk low | autofix none | requires: tokenSession
Intent: JWT payloads are readable by anyone holding the token.
Checks:
  - Inspect claims for PII or secrets
Mode: ai-assisted. Look in: Token payload construction: jwt.sign({, sign(payload), SignJWT, createToken payload, claims object literals | Personal data in claims: email, phone, name, address, national ID, role details
FAIL when:
  - JWT payload includes email, phone or full name
  - Password hash or secret inside token claims
PASS/ACCEPT when:
  - Claims limited to identifiers, scopes and timing
  - No secrets in the payload
  - Payload holding a subject ID, scopes and timing claims only
  - Opaque reference tokens with server-side lookup
  - Encrypted JWE tokens
Runtime check: Decode an issued token payload and list its claims; confirm there are no personal or secret fields.
Exceptions:
  - Encrypted JWE tokens
Full procedure and acceptance criteria: `qualityguard rules explain SES-LIF-010`

## SES-LIF-011 Concurrent session and token binding policy defined
low | optional | fix risk low | autofix none | requires: tokenSession
Intent: Binding tokens to devices reduces replay value.
Checks:
  - Check device binding, DPoP, or concurrency policy for high-risk apps
Mode: ai-assisted. Look in: Device binding: DPoP, dpop, cnf claim, deviceId, device_id, sender-constrained, token binding, mTLS client certificates | Concurrency policy: maxSessions, max_sessions, concurrent session limit, single-session policy
FAIL when:
  - High-risk app with unbound bearer tokens, unlimited concurrent sessions and no documented policy
PASS/ACCEPT when:
  - Binding or concurrency limit enforced where the policy requires it
  - Policy documented
  - DPoP or mTLS sender-constrained tokens
  - Documented concurrent-session limit enforced server-side
Exceptions:
  - Low-risk apps
Full procedure and acceptance criteria: `qualityguard rules explain SES-LIF-011`

## UPD-SES-001 App update keeps the user signed in unless re-login is required
high | conditional | fix risk moderate | autofix none | requires: userAuthentication, tokenSession
Intent: Shipping an update must not sign users out or discard stored tokens because a storage key, keychain service, access group, shared preference name or encryption alias changed.
Checks:
  - Find code that changes token storage keys, keychain service or access group, shared preference names, encryption key aliases or the app identifier relative to the previous release
  - Check the new build reads tokens written by the previous build or migrates them before deleting the old item
  - Check any deliberate forced sign-in after an update is documented as required
Mode: ai-assisted. Look in: "**/*.{dart,kt,java,swift,ts,tsx,js}" | Identifiers: kSecAttrService, kSecAttrAccessGroup, flutter_secure_storage options, EncryptedSharedPreferences, Keystore alias, SharedPreferences name, keychain group, bundle identifier, applicationId
FAIL when:
  - Keychain service name changed in the new build, so the previous token is never found and every user is signed out after update
  - Encryption key alias renamed, so the stored session cannot be decrypted and the first launch after update asks for sign-in
PASS/ACCEPT when:
  - Token storage identifiers are unchanged, or old items are read and migrated before deletion, so sessions survive the update
  - Migration step reads old items then removes them
  - Re-login required and documented for a security release
Exceptions:
  - Releases that deliberately rotate credentials or consent, documented in release notes
Full procedure and acceptance criteria: `qualityguard rules explain UPD-SES-001`

## INT-SGN-001 Responses arriving after sign-out do not write into the next session
high | conditional | fix risk low | autofix none | requires: userAuthentication
Intent: An in-flight request from the previous account must not write its result into the cache or state of the account that signs in next.
Checks:
  - Find in-flight requests and async callbacks that write into shared state, caches or local storage keyed by user or session
  - Check sign-out cancels or invalidates pending requests, or the result is tagged with the user id and discarded when it does not match the current user
  - Check the user-scoped stores are cleared before the next account loads
Mode: ai-assisted. Look in: "**/*.{dart,kt,java,swift,ts,tsx,js}" | Identifiers: signOut, logout, clearSession, CancelToken, cancelAll, Task.cancel, AbortController, onDispose, invalidateQueries, cache.clear
FAIL when:
  - Profile fetch started before logout completes after login as another user and overwrites the new user's cached profile
  - Feed request from the previous account returns after logout and its items are shown until the next refresh
PASS/ACCEPT when:
  - Sign-out cancels or guards late results, and the next account loads only its own data
  - Pending requests cancelled in sign-out
  - Result tagged with user id and dropped on mismatch
Exceptions:
  - Apps with a single account per install and no sign-out path
Full procedure and acceptance criteria: `qualityguard rules explain INT-SGN-001`
