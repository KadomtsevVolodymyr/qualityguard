# backend-input-validation: rule instructions

Generated from the rule registry. Do not edit by hand.

## BE-VAL-001 Server-side validation of request payloads
high | conditional | fix risk low | autofix none | requires: httpServer
Intent: Never trust client-side checks; the server must validate shape, type and range of every external input.
Checks:
  - Verify each handler validates body, query and path parameters with a schema or explicit checks before use.
Mode: ai-assisted. Look in: Route handlers: app.get/post/put/patch, @Body/@Query/@Param decorators, @app.post in FastAPI, Controller actions, Gin/Echo handlers, Spring @RequestBody, Rails controllers with params | Validation: zod, joi, yup, class-validator, pydantic models, marshmallow, serializers, express-validator, go-playground/validator, @Valid, FluentValidation, Form Request classes
FAIL when:
  - Handler reads req.body fields and writes to the database without any type or range check
  - Path or query id used in a query with no format check
  - Validation performed only in the frontend or by a comment
PASS/ACCEPT when:
  - Each handler validates body, query and path before use and returns 400 or 422 on failure
  - Validation runs before the first side effect
  - Schema validation middleware applied to the router
  - Framework-typed DTOs with validation decorators
  - Handler behind a gateway that already validates against the same contract, when documented
Exceptions:
  - Internal-only handlers behind an already validating gateway.
Full procedure and acceptance criteria: `qualityguard rules explain BE-VAL-001`

## BE-VAL-002 Request body size limits
medium | conditional | fix risk low | autofix none | requires: httpServer
Intent: Unbounded request bodies let one client exhaust memory or bandwidth.
Checks:
  - Check that the HTTP server or framework sets a maximum body size and JSON depth for each route class.
Mode: ai-assisted. Look in: Body parser limits: express.json({ limit }), bodyParser limit, body-parser, MAX_CONTENT_LENGTH, client_max_body_size, FastAPI/Starlette body size middleware, Spring spring.servlet.multipart.max-request-size, server.max-http-request-header-size, ASP.NET MaxRequestBodySize | Reverse proxy and gateway config in the repo: nginx client_max_body_size, Ingress annotations, API gateway request limits
FAIL when:
  - Body parser with no limit option on a JSON route
  - Server accepts unbounded request bodies and buffers them fully
PASS/ACCEPT when:
  - A maximum body size is set for JSON routes and larger for upload routes
  - Oversized requests receive 413 without being buffered in full
  - Framework default body limit that is explicitly documented
  - Reverse proxy limit defined in repo infrastructure
  - Upload route that streams to storage with its own cap
Exceptions:
  - Dedicated upload routes that stream to storage with their own cap.
Full procedure and acceptance criteria: `qualityguard rules explain BE-VAL-002`

## BE-VAL-003 File upload type and size validation
high | conditional | fix risk moderate | autofix none | requires: httpServer, fileUpload
Intent: Uploaded files are untrusted content and must be checked and stored safely.
Checks:
  - Verify uploads check size, declared and sniffed content type, and are stored outside executable paths with generated names.
Mode: ai-assisted. Look in: Upload handlers: multer, busboy, formidable, FastAPI UploadFile, Django request.FILES, Flask request.files, Spring MultipartFile, ASP.NET IFormFile, Go r.FormFile, Rails ActiveStorage uploads | Storage writes: fs.writeFile with req.file paths, S3 put_object with original filename, save(file.filename), public static directories
FAIL when:
  - Stored path built from file.originalname or filename
  - Only the Content-Type header or extension is checked
  - Uploaded files saved into a directory served as static executable content
PASS/ACCEPT when:
  - Size cap and sniffed type check run before storage
  - Stored names are generated and the original name is kept only as metadata
  - Asynchronous scanning and validation by the storage service before the file is served
  - Trusted internal admin import with a documented source
  - Allowlisted MIME types plus random server-generated file names plus a size limit, with uploads never served to other users
  - MIME allowlist plus size limit plus server-generated names with uploads never served back to other users, without content sniffing
Exceptions:
  - Trusted internal admin imports.
Full procedure and acceptance criteria: `qualityguard rules explain BE-VAL-003`

## BE-VAL-004 Allowlisted fields on write (no mass assignment)
high | conditional | fix risk moderate | autofix none | requires: httpServer | confirm: Create or update handlers bind request bodies directly to ORM models, DTOs or entity objects
Intent: Binding request bodies directly onto persistence models lets clients set fields such as role or ownerId.
Checks:
  - Check that create and update handlers copy only allowlisted fields into models or DTOs.
Mode: ai-assisted. Look in: Direct binding: Model.create(req.body), Model.update(req.body), User(**request.json), Model(**data), @RequestBody entity types, Object.assign(model, req.body), ORM mass-assignment options (permit!, attr_accessible absent), .update(**payload) | Allowlists and DTOs: pick(), zod .pick, pydantic response/request schemas with explicit fields, permit(), Java DTO classes, mapstruct mappings
FAIL when:
  - Model.update(req.body) or User(**payload) where the model contains role or ownerId
  - Same entity class is both response model and request body and includes privileged fields
PASS/ACCEPT when:
  - Create and update copy only allowlisted fields
  - Privileged attributes are set only by server-side logic checked for authorization
  - Input DTO that declares only safe fields
  - pick or permit call with an explicit allowlist
  - Admin-only tooling where every field is intentionally editable
Exceptions:
  - Admin-only tooling where every field is intentionally editable.
Full procedure and acceptance criteria: `qualityguard rules explain BE-VAL-004`

## API-VAL-001 Validate requests against the declared schema
high | conditional | fix risk low | autofix none | requires: httpServer
Intent: Requests that deviate from the published schema should be rejected consistently.
Checks:
  - Verify routes validate payloads against the OpenAPI or typed schema used for documentation.
Mode: ai-assisted. Look in: OpenAPI or typed schema usage: openapi.yaml, express-openapi-validator, FastAPI pydantic request models, NestJS ValidationPipe, springdoc with @Valid, oapi-codegen middleware, Zod schemas on routes | Validation calls in handlers: schema.parse(, validate(, Validator.validate, ajv.compile, @Valid, model_validate
FAIL when:
  - Route documented with a required field that the handler never validates
  - Handler accepts a body with a wrong type (string for integer) and passes it to business logic
  - Violations return 500 or are silently coerced
PASS/ACCEPT when:
  - Each route validates against the documented schema and returns 4xx naming the offending field
  - Framework validation generated from the OpenAPI schema
  - Typed request models that validate at the framework level
  - Webhook receiver with documented tolerance for extra fields, where signature is verified (see API-WHK-001)
  - Server ignores unknown extra fields where the contract allows additional properties (see API-CTR-003)
Exceptions:
  - Webhook receivers that must tolerate vendor payload drift.
Full procedure and acceptance criteria: `qualityguard rules explain API-VAL-001`

## API-VAL-002 Content-Type enforcement
medium | conditional | fix risk low | autofix none | requires: httpServer
Intent: Parsing a body under the wrong content type causes ambiguity and parser-confusion bugs.
Checks:
  - Check handlers return 415 when the Content-Type is unsupported and 406 when Accept cannot be satisfied.
Mode: ai-assisted. Look in: Content-Type checks: req.is('application/json'), request.headers['content-type'], @Consumes, consumes:, Content-Type middleware, express.json({ type }), body parser content negotiation | Accept handling: produces, @Produces, Accept header checks, 406 responses, content negotiation helpers
FAIL when:
  - JSON parser applied to a text/plain body or a body with no Content-Type
  - Unsupported Content-Type falls through and the body is parsed as JSON anyway
PASS/ACCEPT when:
  - Unsupported Content-Type returns 415 and only declared media types are parsed
  - Framework rejects unsupported types before routing
  - Generic upload sink that sniffs content by design
Exceptions:
  - Endpoints that deliberately sniff content such as generic upload sinks.
Full procedure and acceptance criteria: `qualityguard rules explain API-VAL-002`

## API-VAL-003 Closed enumerations and bounds on inputs
medium | conditional | fix risk low | autofix none | requires: httpServer
Intent: Free-form strings or unbounded numbers where a closed set is expected invite invalid state.
Checks:
  - Check enum, length, range and format constraints exist on request schemas.
Mode: ai-assisted. Look in: Request schema constraints: enum, z.enum, Literal, @IsIn, @Max, @Min, @MaxLength, maxLength, min_length, Field(max_length=, Range, @Size, Length validators | Unbounded input: string fields without length, numeric fields without range, arrays without maxItems, free-form status or type fields
FAIL when:
  - status field accepted as any string and stored
  - Array input with no maximum length
  - Numeric quantity with no range check, allowing negative or huge values
PASS/ACCEPT when:
  - Enums, lengths and ranges exist for constrained fields and violations return 4xx
  - Database enum or check constraint mapped to a 4xx error
  - Intentionally open text fields such as notes with a documented max length
Exceptions:
  - Intentionally open text fields such as notes.
Full procedure and acceptance criteria: `qualityguard rules explain API-VAL-003`

## TST-NEG-001 Negative and boundary cases for validated inputs
medium | recommendation | fix risk low | autofix none | requires: none
Intent: Validation code is mostly boundaries, which happy-path tests miss.
Checks:
  - Check validators have tests for empty, maximum, malformed and unauthorized inputs.
Mode: ai-assisted. Look in: validation code: validate, validator, zod, yup, Joi, class-validator, pydantic models, Bean Validation annotations, guard clauses | external input entry points: request handlers, form submit handlers, deep link parsers, file parsers | test files covering those validators
FAIL when:
  - A validator has only a happy-path test
  - An endpoint that accepts input has no test for over-length or malformed input
PASS/ACCEPT when:
  - Validators have tests for empty, boundary, malformed and unauthorized inputs
  - Trivial pass-through fields with no validation rule (per exceptions)
  - Property-based tests that cover the input domain
  - Repository with no automated tests at all: report TST-REG-002 once instead of every missing-scenario rule
Exceptions:
  - Trivial pass-through fields.
Full procedure and acceptance criteria: `qualityguard rules explain TST-NEG-001`
