# auth-oauth-federation: rule instructions

Generated from the rule registry. Do not edit by hand.

## AUT-OAU-001 Authorization code flow with PKCE for public clients
high | conditional | fix risk moderate | autofix none | requires: userAuthentication | confirm: App or single-page app uses OAuth or OIDC as a public client
Intent: Implicit flow and code flows without PKCE expose codes and tokens.
Checks:
  - Check authorization code with PKCE S256 is used
  - Flag implicit and password grants
Mode: ai-assisted. Look in: Authorisation requests: response_type=code, code_challenge, code_challenge_method, S256, PKCE, flutter_appauth, AppAuth, react-native-app-auth, oidc-client, SPA auth SDKs | Legacy grants: response_type=token, id_token token, grant_type=password, implicit flow, ROPC
FAIL when:
  - Implicit flow or response_type=token in use
  - Authorisation code request sent without code_challenge
PASS/ACCEPT when:
  - Authorisation code with PKCE S256 for every public client
  - No implicit or password grant
  - AppAuth or provider SDK that enforces PKCE S256 by default
  - Confidential backend client authenticating with a client secret
Exceptions:
  - Confidential server clients
Full procedure and acceptance criteria: `qualityguard rules explain AUT-OAU-001`

## AUT-OAU-002 OAuth state or nonce validated
high | conditional | fix risk moderate | autofix none | requires: userAuthentication | confirm: App implements OAuth or OIDC login redirects
Intent: Without state validation, login CSRF and code injection are possible.
Checks:
  - Check state generation, binding to session, and validation on callback
Mode: ai-assisted. Look in: Authorisation request construction: state, nonce, redirect_uri, createAuthorizationUrl, oauth2 authorize, buildAuthUrl | Callback handling: /auth/callback, handleRedirect, code exchange, state comparison, sessionStorage state, state cookie
FAIL when:
  - Callback exchanges the code without comparing state
  - State is a fixed or predictable value
PASS/ACCEPT when:
  - State random, bound to the session and validated on callback
  - Nonce validated for ID tokens
  - Provider SDK that generates and validates state and nonce
  - Flow using PKCE with state validation as the chosen flow requires
Runtime check: Start a login, alter the state parameter in the callback URL, and confirm the app rejects the callback.
Exceptions:
  - Flows protected by PKCE alone as per current guidance
Full procedure and acceptance criteria: `qualityguard rules explain AUT-OAU-002`

## AUT-OAU-003 Redirect URIs exactly matched
high | conditional | fix risk moderate | autofix none | requires: none | confirm: Project registers OAuth redirect URIs with a provider
Intent: Wildcard redirect URIs leak codes to attackers.
Checks:
  - Check registered redirect URI comparison is exact
Mode: ai-assisted. Look in: Redirect URI values: redirect_uri, redirectUri, callbackUrl, CFBundleURLSchemes, applinks, android:scheme, associatedDomains | Provider client configuration files: google-services, client registration JSON, oauth config, env files holding redirect values
FAIL when:
  - Wildcard or domain-wide redirect URI registered
  - Custom scheme that other apps can also claim, used for code redirects
PASS/ACCEPT when:
  - Exact redirect URIs listed
  - HTTPS or verified app links used
  - Exact HTTPS redirect URIs
  - Verified app links or universal links
  - Loopback redirect for native clients
Human evidence needed: Provider console client configuration showing the registered redirect URIs and the matching mode.
Exceptions:
  - Loopback redirects for native clients with port flexibility
Full procedure and acceptance criteria: `qualityguard rules explain AUT-OAU-003`

## AUT-OAU-004 ID tokens from social login verified server-side
high | conditional | fix risk moderate | autofix none | requires: socialLogin
Intent: Trusting client-asserted identity enables account impersonation.
Checks:
  - Check backend verifies Google, Apple ID token signature, aud, and expiry before creating sessions
Mode: ai-assisted. Look in: Server-side token checks: verifyIdToken, google-auth-library, OAuth2Client.verifyIdToken, Apple JWKS, appleid, jwks-rsa, PyJWT with jwks, jwt.decode with verification | Social login endpoints that receive client tokens: /auth/google, /auth/apple, /login/social, signInWithIdToken
FAIL when:
  - Backend decodes the ID token without signature verification
  - Backend creates a session from an email in the client payload with no token check
PASS/ACCEPT when:
  - Signature, aud, iss and exp verified before a session is created
  - Email used only when email_verified is true
  - Provider SDK verifying ID tokens server-side
  - Managed auth backend that exchanges tokens after verification
Runtime check: Send a social login request with a modified or expired ID token; expect rejection and no session.
Exceptions:
  - Provider SDK used server-side
Full procedure and acceptance criteria: `qualityguard rules explain AUT-OAU-004`

## AUT-OAU-005 Account linking requires verified ownership
medium | recommendation | fix risk moderate | autofix none | requires: socialLogin
Intent: Auto-linking by unverified email allows pre-registration takeover.
Checks:
  - Check linking logic requires verified email and reauthentication
Mode: ai-assisted. Look in: Account linking: linkAccount, link provider, mergeAccounts, auto-link, identities, providerId, findByEmail followed by attaching a provider | Email verification checks: email_verified, emailVerified, isEmailVerified
FAIL when:
  - Social login with an unverified email auto-links to an existing account
  - Linking performed with no reauthentication of the existing account
PASS/ACCEPT when:
  - Linking requires an authenticated session plus verified identity
  - Unverified emails are not used for matching
  - Linking performed only after the signed-in user authenticates with the new provider
  - Provider-managed linking that requires proof of control
Runtime check: Create a password account for an email address, then sign in with a social account asserting the same email without verification; expect no automatic linking.
Exceptions:
  - Single provider apps
Full procedure and acceptance criteria: `qualityguard rules explain AUT-OAU-005`

## AUT-OAU-006 Scopes and token audiences minimal
low | recommendation | fix risk low | autofix none | requires: none | confirm: Project requests OAuth scopes or tokens from third-party providers
Intent: Over-broad scopes magnify token theft impact.
Checks:
  - Review requested scopes and token audience restrictions
Mode: ai-assisted. Look in: Scope lists: scope:, scopes, SCOPES, scope=, https://www.googleapis.com/auth/, offline_access, read:all, admin scope strings | Audience settings: audience, aud, resource parameter, token issuance configuration
FAIL when:
  - Broad scope such as full drive or mailbox access requested for a feature that needs one resource
  - Access token without audience restriction used across services
PASS/ACCEPT when:
  - Requested scopes map one-to-one to features
  - Tokens audience-restricted where the provider supports it
  - Minimal scope set documented against features
  - Audience-restricted tokens
Exceptions:
  - Admin integrations with documented needs
Full procedure and acceptance criteria: `qualityguard rules explain AUT-OAU-006`
