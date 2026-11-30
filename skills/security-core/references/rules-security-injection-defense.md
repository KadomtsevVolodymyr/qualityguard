# security-injection-defense: rule instructions

Generated from the rule registry. Do not edit by hand.

## SEC-INJ-001 SQL queries parameterized
critical | conditional | fix risk high | autofix none | requires: sqlDatabase
Intent: Concatenating user input into SQL enables data theft and modification.
Checks:
  - Inspect query construction for string concatenation or interpolation with request data
  - Check ORM raw query usage
Mode: ai-assisted. Look in: Raw SQL: .query(, .execute(, .raw(, db.Exec, cursor.execute, createQuery, sql.Raw, text(, JdbcTemplate with string concatenation | String building: template literals, f-strings, + concatenation, String.format, $-interpolation in SQL text | ORM raw escape hatches: Prisma $queryRawUnsafe, Sequelize literal, SQLAlchemy text() with f-strings, ActiveRecord where with string
FAIL when:
  - Request value concatenated into a SQL string
  - f-string or template literal with request data in query text
  - $queryRawUnsafe or equivalent called with a request-derived argument
PASS/ACCEPT when:
  - All request values passed as bound parameters
  - Dynamic identifiers resolved through an allowlist
  - Parameterized queries with ? or $1 placeholders and argument arrays
  - ORM query builders that bind values
  - Dynamic column or table names selected from a fixed allowlist map
Exceptions:
  - Fully static queries
Full procedure and acceptance criteria: `qualityguard rules explain SEC-INJ-001`

## SEC-INJ-002 NoSQL query operators from user input rejected
high | conditional | fix risk moderate | autofix none | requires: nosqlDatabase
Intent: User-supplied objects can inject operators such as $ne or $where into document queries.
Checks:
  - Check that request bodies are not passed directly as query filters
  - Look for $where and server-side JS use
Mode: ai-assisted. Look in: MongoDB and document store queries: find(, findOne(, updateOne(, aggregate(, $where, $regex, Mongoose Model.find | Request-to-filter passthrough: req.body, req.query, request.json() used as filter objects | Validators: mongo-sanitize, express-mongo-sanitize, Joi, zod, pydantic, class-validator
FAIL when:
  - Mongo find or update receives req.body as filter
  - $where or $function built from request data
  - No scalar type check before using a value as a filter
PASS/ACCEPT when:
  - Filter fields are picked explicitly and cast to string or number
  - Operator keys rejected with 400
  - Filter built from explicit fields and typed scalar values
  - Sanitizer middleware applied before the handler
Exceptions:
  - Admin tools with trusted input
Full procedure and acceptance criteria: `qualityguard rules explain SEC-INJ-002`

## SEC-INJ-003 OS command execution avoids untrusted input
critical | conditional | fix risk high | autofix none | requires: none
Intent: Shell invocation with user data allows arbitrary command execution.
Checks:
  - Find exec, system, spawn with shell, and backticks using external input
  - Check argument array use versus shell strings
Mode: ai-assisted. Look in: Process execution: exec, execSync, spawn with shell: true, system(, popen, subprocess with shell=True, os.system, Runtime.getRuntime().exec, Process.Start, child_process | Shell string building: template literals or concatenation passed to exec or shell calls | Backticks and $() in shell scripts or PHP shell_exec, passthru
FAIL when:
  - exec or system call with template literal containing request values
  - subprocess with shell=True and a user-provided argument
PASS/ACCEPT when:
  - argv array with no shell and allowlisted or validated values
  - Command arguments limited to a closed enum
  - execFile or spawn with an argv array and shell disabled, and validated values
  - Fixed command strings with no external input
Exceptions:
  - Fixed commands with no external input
Full procedure and acceptance criteria: `qualityguard rules explain SEC-INJ-003`

## SEC-INJ-004 File paths from users are canonicalized and confined
high | conditional | fix risk moderate | autofix none | requires: none
Intent: Path traversal lets attackers read or overwrite files outside intended directories.
Checks:
  - Trace user-provided names into filesystem calls
  - Verify canonical path stays under the base directory
Mode: ai-assisted. Look in: Filesystem calls: open, readFile, createReadStream, sendFile, res.download, File(, os.path.join, Path.Combine, FileInputStream, fs.writeFile | Uploaded file names: req.file.originalname, multipart filename, Content-Disposition values | Path join helpers that take a user segment, such as storage keys or user-id folders
FAIL when:
  - path.join(base, req.params.name) read with no realpath containment check
  - Upload stored under the client-provided originalname with no sanitization
  - Path contains user input that can include ../ and no check
PASS/ACCEPT when:
  - Resolved path verified to be inside the base directory
  - File name generated server-side
  - Server-generated UUID file names with no user-controlled path segment
  - Library that enforces root confinement such as send with root option or safe-path helpers
  - Upload middleware that strips path components or generates the stored name (busboy basename handling, multer diskStorage with generated names)
Exceptions:
  - Paths chosen entirely by server logic
Full procedure and acceptance criteria: `qualityguard rules explain SEC-INJ-004`

## SEC-INJ-005 Server-side templates do not render user-controlled template source
high | conditional | fix risk moderate | autofix none | requires: none
Intent: Template injection turns user text into code evaluated on the server.
Checks:
  - Check that user input is passed as data, not concatenated into template strings
  - Look for render_template_string style APIs with input
Mode: ai-assisted. Look in: Template engines: render_template_string, Jinja2 Template(, Handlebars.compile, EJS render with user strings, Twig createTemplate, Velocity, Freemarker Template from string | Email or PDF generators that compile templates from database or request text | Template editor or CMS features that save user-authored templates
FAIL when:
  - render_template_string with an f-string or concatenated request value
  - Template source saved from user input and compiled at render time without sandboxing
PASS/ACCEPT when:
  - Template name is a constant and values are passed as context
  - Autoescape is on for HTML output
  - Templates loaded from files with user values passed in the context object
  - Sandboxed template engine for an intentional user-template feature
Exceptions:
  - Intentional template editors with sandboxing
Full procedure and acceptance criteria: `qualityguard rules explain SEC-INJ-005`

## SEC-INJ-006 Untrusted data is not deserialized into arbitrary objects
critical | conditional | fix risk high | autofix none | requires: none
Intent: Unsafe deserialization can yield remote code execution or logic tampering.
Checks:
  - Search for native object deserializers, pickle, ObjectInputStream, and yaml.load on external input
  - Check type allowlists
Mode: ai-assisted. Look in: Python: pickle.load, pickle.loads, yaml.load without SafeLoader, marshal.loads, shelve.open on external data | Java: ObjectInputStream.readObject, XMLDecoder, XStream fromXML, Jackson enableDefaultTyping | PHP unserialize(, Ruby Marshal.load and YAML.load, .NET BinaryFormatter, Node node-serialize unserialize, eval of JSON-like input
FAIL when:
  - pickle.loads on request body or cookie
  - yaml.load without a safe loader on uploaded or external content
  - ObjectInputStream over a socket or HTTP body
PASS/ACCEPT when:
  - Only JSON or protobuf parsed from external input
  - Signature verified before any native deserialization
  - yaml.safe_load or SafeLoader on external YAML
  - JSON parsed into a typed schema with no class resolution
  - Deserialization of an internally signed blob verified before parsing
Exceptions:
  - Deserialization of internally signed trusted blobs
Full procedure and acceptance criteria: `qualityguard rules explain SEC-INJ-006`

## SEC-INJ-007 XML parsers disable external entities
high | conditional | fix risk moderate | autofix none | requires: none
Intent: XXE allows file disclosure and SSRF via entity expansion.
Checks:
  - Check parser configuration for DTD and external entity processing
  - Review SOAP and SVG upload handling
Mode: ai-assisted. Look in: XML parsers: DocumentBuilderFactory, SAXParserFactory, XMLInputFactory, lxml.etree, xml.etree, defusedxml usage, libxml2 options, Nokogiri, SimpleXML, System.Xml XmlReader | SOAP handlers, SVG and DOCX upload handlers that parse XML parts | Parser feature settings: disallow-doctype-decl, external-general-entities, resolve_entities, XML_PARSE_NOENT
FAIL when:
  - DocumentBuilderFactory without disallow-doctype-decl or external entity features off
  - lxml parser with resolve_entities=True on uploaded XML
  - Standard library xml parser used on untrusted input without defusedxml
PASS/ACCEPT when:
  - Parser configured with DTD disabled and external entities off
  - Entity expansion limits set in the parser options
  - Parser where DTDs are disabled by default in the pinned version, verified in the changelog or docs
  - JSON-only service with no XML parsing
Exceptions:
  - Parsers that disable DTD by default in the pinned version
Full procedure and acceptance criteria: `qualityguard rules explain SEC-INJ-007`

## SEC-INJ-008 Log entries neutralize user-controlled newlines
low | recommendation | fix risk low | autofix none | requires: none
Intent: Log injection lets attackers forge entries or poison log viewers.
Checks:
  - Check that user values in log lines are escaped or logged as structured fields
  - Review log viewer rendering
Mode: ai-assisted. Look in: Logging calls: logger., console., log., print, Log.d, NSLog, Timber, Logger.info, log.Printf, with request values interpolated | Structured logger configuration: pino, winston, structlog, logback JSON encoder, zap | Log viewer or admin UI that renders log lines: HTML templates, dashboards with innerHTML
FAIL when:
  - Plain text log line uses raw request header or username with no CR/LF handling
  - Log viewer renders log text with innerHTML and no escaping
PASS/ACCEPT when:
  - Structured fields used for user values
  - Control characters escaped before writing
  - JSON logger that escapes control characters
  - Values logged as structured key-value fields
Exceptions:
  - Binary-safe structured log pipelines
Full procedure and acceptance criteria: `qualityguard rules explain SEC-INJ-008`

## SEC-INJ-009 Regular expressions on untrusted input are ReDoS-safe
medium | recommendation | fix risk moderate | autofix none | requires: none
Intent: Catastrophic backtracking regexes allow cheap denial of service.
Checks:
  - Identify nested quantifiers and overlapping alternations applied to user input
  - Check input length caps before matching
Mode: ai-assisted. Look in: Regex literals and constructors: new RegExp, re.compile, Pattern.compile, Regex(, regexp.MustCompile, preg_match, .match(/, .test(/ on request or stored user text | Validation regexes for email, URL, username, and markdown or parser inputs | Length checks before matching: maxLength, max_length, limit validators
FAIL when:
  - Nested quantifier applied to request text with no length cap
  - Email or markdown regex with (x+)+ style backtracking on unbounded input
PASS/ACCEPT when:
  - Input length capped before matching
  - Patterns are linear or run with a timeout or RE2
  - Regex on fixed internal strings or config
  - Linear-time engine such as RE2 or Rust regex crate
  - Pattern with no nested or overlapping quantifiers
Exceptions:
  - Regexes on fixed internal strings
Full procedure and acceptance criteria: `qualityguard rules explain SEC-INJ-009`

## SEC-INJ-010 GraphQL and query-language builders use variables
high | conditional | fix risk moderate | autofix none | requires: none
Intent: String-built GraphQL, LDAP, XPath, or search queries are injectable like SQL.
Checks:
  - Find query strings assembled from request values for LDAP, XPath, Elasticsearch, or GraphQL
  - Verify parameterization or escaping helpers
Mode: ai-assisted. Look in: LDAP filters: ldap_search, DirectorySearcher Filter, (uid= string building, ldap3 search_filter | XPath expressions: xpath(, XPathExpression evaluate with concatenation | Elasticsearch or OpenSearch query strings: query_string with user text, string-built JSON queries, GraphQL query strings built with template literals
FAIL when:
  - LDAP filter string built with concatenated username and no escape
  - GraphQL query text built by template literal with request values
  - Elasticsearch query_string built from raw user input
PASS/ACCEPT when:
  - GraphQL variables used for dynamic values
  - LDAP and XPath values escaped or bound
  - GraphQL operations with variables passed in the variables object
  - Escape helpers such as ldap.escapeFilterValue applied to values
  - Elasticsearch query DSL objects with user strings as term values
Exceptions:
  - Static queries
Full procedure and acceptance criteria: `qualityguard rules explain SEC-INJ-010`
