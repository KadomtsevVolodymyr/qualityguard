# security-web-browser-defenses: rule instructions

Generated from the rule registry. Do not edit by hand.

## SEC-WEB-001 Output encoding for untrusted data in HTML
high | conditional | fix risk moderate | autofix none | requires: webUi
Intent: Contextual output encoding prevents reflected, stored, and DOM XSS.
Checks:
  - Check templates and render paths for unescaped interpolation of user data
  - Review innerHTML, document.write, and v-html style sinks
Mode: ai-assisted. Look in: Templates with raw output: Jinja2 |safe, Django mark_safe, Rails raw and html_safe, Handlebars triple-stache, Go template.HTML, Thymeleaf th:utext | Frontend sinks: innerHTML, outerHTML, document.write, insertAdjacentHTML, v-html, dangerouslySetInnerHTML, [innerHTML] binding, bypassSecurityTrust | Server-side reflected output: query params echoed into HTML, error pages rendering input
FAIL when:
  - innerHTML assigned a value from an API response or URL parameter with no sanitizer
  - Template uses |safe or html_safe on user-supplied text
  - v-html bound to user content
PASS/ACCEPT when:
  - User data rendered through autoescaped interpolation or textContent
  - Raw HTML sinks receive only sanitized or constant input
  - Framework interpolation with autoescape on
  - textContent or createTextNode assignments
  - Constant HTML strings with no user data
Exceptions:
  - Trusted static HTML
Full procedure and acceptance criteria: `qualityguard rules explain SEC-WEB-001`

## SEC-WEB-002 Rich HTML is sanitized with a vetted sanitizer
high | conditional | fix risk moderate | autofix none | requires: webUi
Intent: Intentional HTML rendering such as dangerouslySetInnerHTML requires allowlist sanitization.
Checks:
  - Find raw HTML injection APIs and trace their data
  - Verify sanitizer such as DOMPurify with strict config
Mode: ai-assisted. Look in: Raw HTML injection: dangerouslySetInnerHTML, v-html, innerHTML with markdown or rich text, html rendering from CMS or WYSIWYG content | Sanitizer libraries and their config: DOMPurify.sanitize, sanitize-html, bleach, Loofah, HtmlSanitizer, rehype-sanitize | Markdown renderer options: marked, markdown-it html option, remark allowDangerousHtml
FAIL when:
  - dangerouslySetInnerHTML with user content and no sanitize call
  - Markdown renderer with html: true and no sanitizer
  - Sanitizer applied before a transform that adds markup
PASS/ACCEPT when:
  - Sanitizer allowlist config applied immediately before the sink
  - Markdown HTML disabled
  - DOMPurify with a strict allowlist config applied immediately before rendering
  - Markdown renderer with HTML disabled and no raw sink
Exceptions:
  - Content authored only by trusted admins and versioned in the repo
Full procedure and acceptance criteria: `qualityguard rules explain SEC-WEB-002`

## SEC-WEB-003 Content Security Policy deployed
medium | recommendation | fix risk moderate | autofix none | requires: webUi
Intent: CSP limits damage from XSS by restricting script sources.
Checks:
  - Inspect response headers or meta for CSP
  - Check for unsafe-inline and wildcard script-src
Mode: runtime. Look in: CSP headers in server, framework, and CDN config: Content-Security-Policy, helmet contentSecurityPolicy, Django CSP middleware, next.config headers, vercel.json headers, netlify _headers | Meta tags: http-equiv Content-Security-Policy in HTML templates | Report-only policies: Content-Security-Policy-Report-Only and report-uri or report-to
FAIL when:
  - No CSP on HTML responses
  - script-src includes unsafe-inline or unsafe-eval without nonce or hash
  - script-src *
PASS/ACCEPT when:
  - Enforced CSP with nonce or hash-based script-src
  - Report-only phase documented
  - Nonce or hash-based script-src without unsafe-inline
  - Report-only policy with a documented enforcement plan
Runtime check: curl -sI https://PRODUCTION_HOST and inspect Content-Security-Policy for script-src without unsafe-inline or wildcard sources.
Exceptions:
  - Static sites without active content
Full procedure and acceptance criteria: `qualityguard rules explain SEC-WEB-003`

## SEC-WEB-004 State-changing requests protected against CSRF
high | conditional | fix risk moderate | autofix none | requires: webUi | confirm: Application uses cookie-based session authentication
Intent: Cookie-authenticated browsers send credentials automatically, so unsafe requests need CSRF defenses.
Checks:
  - Check anti-CSRF tokens or SameSite plus origin verification on POST, PUT, PATCH, DELETE
  - Ensure GET has no side effects
Mode: ai-assisted. Look in: CSRF middleware: csurf, csrf_protect, Django CsrfViewMiddleware, Rails protect_from_forgery, Spring csrf(), ASP.NET ValidateAntiForgeryToken, Laravel VerifyCsrfToken | Cookie session config: SameSite attribute, session cookie settings in framework config | State-changing routes: POST, PUT, PATCH, DELETE handlers; GET handlers that write data
FAIL when:
  - Session cookie auth on POST routes with CSRF middleware disabled
  - csrf_exempt on a state-changing view with no other check
  - GET route that deletes or updates data
PASS/ACCEPT when:
  - CSRF middleware enabled globally
  - Unsafe routes validate token or Origin
  - Bearer token auth in the Authorization header with no cookie session
  - JSON API that requires a custom header and rejects simple cross-site requests
Exceptions:
  - APIs using only bearer tokens in Authorization header
Full procedure and acceptance criteria: `qualityguard rules explain SEC-WEB-004`

## SEC-WEB-005 CORS does not combine wildcard or reflected origin with credentials
high | conditional | fix risk moderate | autofix none | requires: httpServer
Intent: Overly permissive CORS lets hostile sites read authenticated responses.
Checks:
  - Review Access-Control-Allow-Origin logic for reflection of Origin header
  - Check credentials flag with wildcards
Mode: ai-assisted. Look in: CORS middleware: cors(), Flask-CORS, django-cors-headers CORS_ALLOWED_ORIGINS, Rails rack-cors origins, Spring @CrossOrigin, ASP.NET AddCors | Manual headers: Access-Control-Allow-Origin set from request Origin, Access-Control-Allow-Credentials | Origin allowlist config and environment variables
FAIL when:
  - Access-Control-Allow-Origin echoes any Origin with credentials true
  - origin: true with credentials true
  - Wildcard origin with credentials enabled
PASS/ACCEPT when:
  - Explicit allowlist of origins loaded from configuration
  - Credentials only for allowlisted origins
  - Wildcard origin on a public, unauthenticated, read-only endpoint with no credentials
  - Origin allowlist check before reflecting the origin
Exceptions:
  - Public unauthenticated APIs allowing wildcard
Full procedure and acceptance criteria: `qualityguard rules explain SEC-WEB-005`

## SEC-WEB-006 Clickjacking protection via frame-ancestors
medium | recommendation | fix risk moderate | autofix none | requires: webUi
Intent: Preventing hostile framing protects sensitive actions from UI redress.
Checks:
  - Check CSP frame-ancestors or X-Frame-Options on authenticated pages
  - Verify intentional embeds are allowlisted
Mode: runtime. Look in: frame-ancestors in CSP config, X-Frame-Options in helmet frameguard, Django X_FRAME_OPTIONS, Rails default_headers, edge header rules | Pages that require authentication and sensitive action forms: account, payment, settings, transfer routes | Embeddable widget routes intentionally framed by partners
FAIL when:
  - Account or payment page returns no frame-ancestors and no X-Frame-Options
  - X-Frame-Options removed globally to allow one widget
PASS/ACCEPT when:
  - frame-ancestors 'none' or 'self' on authenticated pages
  - Embed routes allowlist named partner origins
  - frame-ancestors 'none' or SAMEORIGIN on sensitive pages
  - Partner-embeddable widget routes with frame-ancestors allowlist
Runtime check: curl -sI https://PRODUCTION_HOST/account and confirm a frame-ancestors directive or X-Frame-Options header is present on the authenticated page.
Exceptions:
  - Pages designed to be embedded publicly
Full procedure and acceptance criteria: `qualityguard rules explain SEC-WEB-006`

## SEC-WEB-007 Baseline security headers set
low | recommendation | fix risk low | autofix none | requires: webUi
Intent: Headers such as X-Content-Type-Options and Referrer-Policy reduce passive attack surface.
Checks:
  - Check nosniff, Referrer-Policy, and Permissions-Policy presence
  - Verify headers on error pages
Mode: runtime. Look in: Header middleware: helmet, secure-headers, django-security SecurityMiddleware, Rails default_headers, next.config headers, vercel.json, netlify _headers, nginx add_header | Header names: X-Content-Type-Options, Referrer-Policy, Permissions-Policy, Cross-Origin-Opener-Policy | Error page templates that may bypass the global header middleware
FAIL when:
  - X-Content-Type-Options missing on HTML or JSON responses
  - Referrer-Policy unsafe-url or missing
  - Error pages without the headers
PASS/ACCEPT when:
  - nosniff and restrictive Referrer-Policy on all responses
  - Permissions-Policy present
  - Headers set at the CDN or edge with the same values
  - Permissions-Policy that disables only the features the app does not use
Runtime check: curl -sI on a production page and a 404 URL; confirm X-Content-Type-Options nosniff and a Referrer-Policy header are present on both.
Exceptions:
  - APIs consumed only by native clients
Full procedure and acceptance criteria: `qualityguard rules explain SEC-WEB-007`

## SEC-WEB-008 Redirect targets are validated
medium | conditional | fix risk moderate | autofix none | requires: httpServer
Intent: Open redirects enable phishing and token theft through trusted domains.
Checks:
  - Trace redirect parameters such as next and returnUrl
  - Check allowlist or relative-path-only enforcement
Mode: ai-assisted. Look in: Redirect calls: res.redirect, redirect(, HttpResponseRedirect, Location headers, return_to, next, returnUrl, redirect_uri, continue, RelayState query parameters | Login and logout flows that carry a return URL | Shared redirect helpers and allowlist utilities
FAIL when:
  - res.redirect(req.query.next) with no check
  - Check uses startsWith('/') only, which allows //evil.com
  - Allowlist compared on an unparsed string containing user info
PASS/ACCEPT when:
  - Target parsed and host compared with allowlist
  - Relative path validated to reject protocol-relative and scheme forms
  - Redirect to a fixed internal route
  - Relative-path-only check after normalization
Exceptions:
  - Fixed redirects
Full procedure and acceptance criteria: `qualityguard rules explain SEC-WEB-008`

## SEC-WEB-009 postMessage origin verified
medium | conditional | fix risk moderate | autofix none | requires: webUi
Intent: Handlers that trust any message origin let other windows inject commands.
Checks:
  - Check message event listeners for origin comparison
  - Check targetOrigin on postMessage sends
Mode: ai-assisted. Look in: Message listeners: addEventListener('message', ...), window.onmessage, Angular fromEvent message, iframe communication helpers | postMessage calls: window.postMessage, frame.contentWindow.postMessage with '*' or missing targetOrigin | Wrapper functions for cross-window messaging
FAIL when:
  - Message listener acts on event.data with no origin check
  - postMessage with '*' carrying tokens or user data
  - Origin check uses indexOf or endsWith that allows lookalike domains
PASS/ACCEPT when:
  - Exact origin equality check at the top of the listener
  - Sends specify concrete targetOrigin
  - Origin compared to exact string allowlist before handling
  - Send with concrete targetOrigin set to a known origin
Exceptions:
  - Messages with non-sensitive payload and no side effects
Full procedure and acceptance criteria: `qualityguard rules explain SEC-WEB-009`

## SEC-WEB-010 Third-party scripts use Subresource Integrity or are self-hosted
low | recommendation | fix risk low | autofix none | requires: webUi
Intent: Compromised CDN scripts execute with full page privileges.
Checks:
  - List externally loaded scripts and styles
  - Check integrity attributes with fixed versions
Mode: ai-assisted. Look in: script and link tags with src or href pointing to external hosts: cdn., unpkg, jsdelivr, googleapis, cdnjs, third-party analytics and widget domains | Tag manager containers: GTM, Segment, Tealium config and dynamic script injection | integrity attributes on script and link tags, and package lock entries for self-hosted assets
FAIL when:
  - External script without integrity attribute
  - Floating version such as latest or a major-only URL with no hash
  - Dynamic tag injected with no owner or review
PASS/ACCEPT when:
  - Each external asset has SRI hash and pinned version
  - Assets bundled from lockfile
  - Self-hosted or bundled asset from the lockfile
  - Tag manager with an approved container list and change control documented
Exceptions:
  - Vendor scripts that change by design
Full procedure and acceptance criteria: `qualityguard rules explain SEC-WEB-010`

## SEC-WEB-011 File uploads validated and stored safely
high | conditional | fix risk moderate | autofix none | requires: fileUpload
Intent: Uploads can carry executables, oversized payloads, or path tricks.
Checks:
  - Check size limits, content-type sniffing, extension allowlists, and storage outside web root
  - Verify generated filenames
Mode: ai-assisted. Look in: Upload handlers: multer, busboy, formidable, request.files, UploadedFile, MultipartFile, IFormFile, FileField, ActiveStorage attach, presigned upload endpoints | Size limits: multer limits, client_max_body_size, MAX_CONTENT_LENGTH, multipart max file size config | Storage calls: write to public directory, bucket put with ACL public-read, filename passed from client
FAIL when:
  - Extension-only allowlist with no content check
  - Client filename used as the stored path or public URL
  - Uploaded HTML or SVG served from the app origin
PASS/ACCEPT when:
  - Magic-byte check and size limit enforced server-side
  - Random stored name in non-executable storage
  - Upload that is scanned by an upstream service and served from an isolated domain
  - Image pipeline that re-encodes the image and discards the original bytes
Exceptions:
  - Trusted internal uploaders
Full procedure and acceptance criteria: `qualityguard rules explain SEC-WEB-011`

## SEC-WEB-012 Target blank links set rel noopener
informational | optional | fix risk trivial | autofix none | requires: webUi
Intent: Prevent reverse tabnabbing from external links.
Checks:
  - Check external links using target blank for rel noopener noreferrer
  - Review dynamically created anchors
Mode: ai-assisted. Look in: Anchor tags with target="_blank" in JSX, templates, and Markdown renderers | Dynamic anchors created in JS with target set to _blank | External link components and markdown link rendering options
FAIL when:
  - <a target="_blank" href="https://external"> with no rel attribute
  - Markdown renderer adds target _blank without rel
PASS/ACCEPT when:
  - rel="noopener noreferrer" on external target _blank links
  - Link component adds rel automatically
  - Modern browser implied noopener when the project documents that it targets those browsers
  - Internal links that do not use target _blank
Exceptions:
  - Links to same-origin trusted pages
Full procedure and acceptance criteria: `qualityguard rules explain SEC-WEB-012`
