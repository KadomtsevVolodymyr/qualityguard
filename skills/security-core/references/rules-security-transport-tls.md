# security-transport-tls: rule instructions

Generated from the rule registry. Do not edit by hand.

## SEC-TLS-001 All network traffic uses TLS
high | conditional | fix risk moderate | autofix none | requires: httpClient
Intent: Plain HTTP exposes data and tokens to interception and modification.
Checks:
  - Search for http:// endpoints in client and server config
  - Check that HTTP requests redirect to HTTPS
Mode: ai-assisted. Look in: Literal URLs: grep for http:// in source, config, .env, Info.plist, strings.xml, Dart and TS constants, Terraform and Helm values | Client base URL configuration and environment-specific endpoints | Redirect configuration for HTTP to HTTPS on servers and load balancers
FAIL when:
  - Production API base URL set to http://
  - Client falls back to http when https fails
PASS/ACCEPT when:
  - All production endpoints use https://
  - HTTP redirects to HTTPS at the edge
  - XML namespace URIs and schema identifiers that are not network endpoints
  - Loopback http://localhost used only in debug builds
Exceptions:
  - Localhost development endpoints
Full procedure and acceptance criteria: `qualityguard rules explain SEC-TLS-001`

## SEC-TLS-002 Cleartext traffic disabled on Android and iOS
high | conditional | fix risk moderate | autofix none | requires: mobileApp
Intent: Platform settings must not globally permit cleartext.
Checks:
  - Check usesCleartextTraffic, network security config, and ATS exceptions
  - Flag NSAllowsArbitraryLoads
Mode: ai-assisted. Look in: Android: android:usesCleartextTraffic in AndroidManifest.xml, res/xml/network_security_config.xml with cleartextTrafficPermitted, debug manifest overlays | iOS: Info.plist NSAppTransportSecurity, NSAllowsArbitraryLoads, NSExceptionDomains entries with NSExceptionAllowsInsecureHTTPLoads | Flutter and React Native network config files that set cleartext permissions
FAIL when:
  - usesCleartextTraffic="true" in the release manifest
  - NSAllowsArbitraryLoads true in release Info.plist
  - Cleartext permitted for base-config in network_security_config
PASS/ACCEPT when:
  - Cleartext disabled in release configuration
  - Only narrow debug-variant exceptions remain
  - Narrow domain exception for a legacy host with a documented reason
  - Debug-only network security config for localhost
Exceptions:
  - Debug-only configs excluded from release
Full procedure and acceptance criteria: `qualityguard rules explain SEC-TLS-002`

## SEC-TLS-003 Certificate validation never disabled
critical | conditional | fix risk high | autofix none | requires: httpClient
Intent: Disabling certificate or hostname verification makes TLS worthless against active attackers.
Checks:
  - Search for custom TrustManager, badCertificateCallback returning true, verify=False, and rejectUnauthorized false
  - Check hostname verifier overrides
Mode: ai-assisted. Look in: Certificate override code: custom TrustManager, X509TrustManager with empty checkServerTrusted, HostnameVerifier returning true, ALLOW_ALL_HOSTNAME_VERIFIER | Python verify=False, ssl._create_unverified_context, urllib3 disable_warnings, rejectUnauthorized false, NODE_TLS_REJECT_UNAUTHORIZED=0 | iOS URLSession didReceive challenge that accepts any trust, Alamofire serverTrustManager disabling evaluation, Flutter badCertificateCallback returning true
FAIL when:
  - TrustManager that accepts every chain in release code
  - verify=False on a production API call
  - badCertificateCallback returns true for all hosts
PASS/ACCEPT when:
  - Default trust evaluation in release code
  - Overrides absent from release config or limited to debug builds
  - Certificate pinning implemented with proper validation after the custom check
  - Override compiled out in release by build flag, with a test-only scope
Exceptions:
  - Test fixtures compiled out of production
Full procedure and acceptance criteria: `qualityguard rules explain SEC-TLS-003`

## SEC-TLS-004 Certificate pinning for high-risk apps
medium | recommendation | fix risk moderate | autofix none | requires: mobileApp | confirm: App handles high-risk data such as banking or health records
Intent: Pinning reduces risk from rogue CAs for banking, health, or similar apps, provided rotation is planned.
Checks:
  - Look for pinning of public key or SPKI with backup pins
  - Check for a rotation plan
Mode: ai-assisted. Look in: Pinning config: network_security_config pin-set, TrustKit, OkHttp CertificatePinner, AFSecurityPolicy pinned keys, Dart SecurityContext, Ktor pinning | Pin values in source or config: sha256/ SPKI hashes, backup pins | Documentation of rotation: docs or runbook files describing pin rotation
FAIL when:
  - Pin set with a single pin and no backup or rotation plan
  - Pin mismatch falls back to default trust
PASS/ACCEPT when:
  - Backup pin present and rotation documented
  - Pin failures fail closed
  - No pinning in a low-risk app
  - Pinning delegated to a vendor SDK that enforces it with documented rotation
Exceptions:
  - Apps without high-risk data where operational risk outweighs benefit
Full procedure and acceptance criteria: `qualityguard rules explain SEC-TLS-004`

## SEC-TLS-005 Modern TLS versions only
medium | conditional | fix risk moderate | autofix none | requires: httpServer
Intent: Obsolete protocol versions and weak ciphers weaken transport protection.
Checks:
  - Check server and proxy config for TLS 1.0 and 1.1 and weak ciphers
  - Verify TLS 1.2 or higher
Mode: runtime. Look in: Server TLS config: nginx ssl_protocols and ssl_ciphers, Apache SSLProtocol, Caddy tls settings, Traefik tls options, load balancer policies in Terraform | Application TLS settings: Node https minVersion, Python ssl.TLSVersion, Java jdk.tls.client.protocols, Go tls.Config MinVersion | Cloud LB or CDN policy resources: aws_lb_listener ssl_policy, Cloudflare min TLS setting
FAIL when:
  - ssl_protocols includes TLSv1 or TLSv1.1
  - minVersion set to TLSv1
  - Weak cipher list enabled on the public listener
PASS/ACCEPT when:
  - Minimum TLS 1.2 or higher
  - Weak ciphers disabled
  - TLS terminated by a managed load balancer with a modern security policy documented in the repo
  - Dev-only TLS settings that are not deployed
Runtime check: Run openssl s_client -connect HOST:443 -tls1_1 against the production endpoint and expect a handshake failure; repeat for -tls1 and confirm TLS 1.2 succeeds.
Exceptions:
  - Managed platforms that control TLS policy
Full procedure and acceptance criteria: `qualityguard rules explain SEC-TLS-005`

## SEC-TLS-006 HSTS enabled for web origins
medium | conditional | fix risk moderate | autofix none | requires: webUi
Intent: Strict-Transport-Security prevents downgrade and cookie hijacking on first-party origins.
Checks:
  - Check for HSTS header with adequate max-age
  - Consider includeSubDomains where appropriate
Mode: runtime. Look in: HSTS headers in server or framework config: Strict-Transport-Security, helmet hsts, Django SECURE_HSTS_SECONDS, Rails force_ssl, Spring headers config | Reverse proxy and CDN header rules: nginx add_header Strict-Transport-Security, Cloudflare HSTS setting, Vercel or Netlify headers file | Domain list for includeSubDomains decisions
FAIL when:
  - No HSTS header on HTTPS responses
  - max-age below 15552000
  - includeSubDomains set while a subdomain serves plain HTTP
PASS/ACCEPT when:
  - HSTS header with max-age of at least six months on HTTPS responses
  - HSTS added by the CDN or edge with the same settings
  - HSTS preload is optional and not required by this rule
Runtime check: curl -sI https://PRODUCTION_HOST and confirm Strict-Transport-Security with max-age of at least 15552000.
Exceptions:
  - Internal tools not exposed to browsers
Full procedure and acceptance criteria: `qualityguard rules explain SEC-TLS-006`

## SEC-TLS-007 Sensitive requests not sent through insecure third-party proxies
low | recommendation | fix risk low | autofix none | requires: httpClient
Intent: Avoid routing credentials through proxies and relays that terminate TLS outside your control.
Checks:
  - Check for third-party CORS proxies or relay services in request paths
  - Inspect URL rewriting of API calls
Mode: ai-assisted. Look in: Hardcoded third-party proxy or relay hosts in source and config: cors-anywhere, corsproxy, allorigins, pipedream relays, public tunnel domains (ngrok, localtunnel) | URL rewriting in API clients that prefixes requests with a proxy host | Environment config setting proxy hosts for credentialed requests
FAIL when:
  - Credentialed API calls prefixed with a public CORS proxy host
  - Authorization header sent to a public relay domain
PASS/ACCEPT when:
  - No public relay in any production request path
  - Proxies are self-hosted or internal
  - Self-hosted proxy or internal gateway on the company network
  - Local development tunnel used only in debug configuration
Exceptions:
  - Public non-sensitive data fetched via proxy
Full procedure and acceptance criteria: `qualityguard rules explain SEC-TLS-007`
