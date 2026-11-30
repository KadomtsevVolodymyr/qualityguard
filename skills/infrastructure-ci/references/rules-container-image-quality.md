# container-image-quality: rule instructions

Generated from the rule registry. Do not edit by hand.

## INF-DOC-001 Containers run as non-root
high | conditional | fix risk low | autofix none | requires: containers
Intent: Root inside a container widens the impact of any compromise.
Checks:
  - Check the Dockerfile sets a numeric non-root USER before the entrypoint.
Mode: ai-assisted. Look in: Dockerfile and Dockerfile.* files, docker-compose.yml, compose.yaml | USER instructions in Dockerfiles, and base image FROM lines (check base image defaults)
FAIL when:
  - Final stage has no USER instruction and the base image runs as root
  - USER root set explicitly in the final stage
PASS/ACCEPT when:
  - Final stage sets a non-root numeric USER before ENTRYPOINT or CMD
  - USER 10001 set in final stage
  - Named non-root user created in the image and set as USER
  - Base image that already defaults to a non-root numeric user
Exceptions:
  - Images that must bind privileged resources, documented and mitigated.
Full procedure and acceptance criteria: `qualityguard rules explain INF-DOC-001`

## INF-DOC-002 Pinned base images
medium | conditional | fix risk low | autofix none | requires: containers
Intent: Floating latest tags make builds unreproducible.
Checks:
  - Check FROM lines use specific version tags or digests.
Mode: ai-assisted. Look in: FROM lines in Dockerfile* files and FROM references in multi-stage builds | Image references in compose files (image: keys) and in CI service containers
FAIL when:
  - FROM node:latest or FROM ubuntu with no tag
  - FROM python (untagged)
PASS/ACCEPT when:
  - Every base image is pinned to a version tag or digest
  - FROM with specific version tag
  - FROM with digest
  - Build-arg based version pin with a documented default
Exceptions:
  - Local development images.
Full procedure and acceptance criteria: `qualityguard rules explain INF-DOC-002`

## INF-DOC-003 Multi-stage builds with minimal runtime image
low | recommendation | fix risk moderate | autofix none | requires: containers
Intent: Compilers and build caches in runtime images enlarge the attack surface and size.
Checks:
  - Check build tooling stays in builder stages and runtime uses slim or distroless images.
Mode: ai-assisted. Look in: Multiple FROM lines with AS builder or build stages in Dockerfile* | Runtime base images: alpine, slim, distroless, scratch, or full images such as node, python, golang, ubuntu in the final stage
FAIL when:
  - Compiler toolchain present in the final image for a compiled app
  - Final stage installs build packages and leaves them in place
PASS/ACCEPT when:
  - Final stage contains only runtime artifacts on a slim or distroless base
  - Single-stage image for an interpreted app with no build step
  - Dev container image documented as such
Exceptions:
  - Images used as dev containers.
Full procedure and acceptance criteria: `qualityguard rules explain INF-DOC-003`

## INF-DOC-004 .dockerignore excludes unneeded files
medium | conditional | fix risk trivial | autofix conditional | requires: containers
Intent: Copying the whole repo leaks .git, env files and node_modules into context and layers.
Checks:
  - Check .dockerignore exists and excludes VCS data, env files and local build outputs.
Mode: ai-assisted. Look in: .dockerignore at the build context root and in each Dockerfile's context directory | COPY and ADD instructions (COPY . . or ADD . patterns that pull whole directories)
FAIL when:
  - COPY . . with no .dockerignore
  - No .git or .env exclusion in .dockerignore while COPY . . is used
PASS/ACCEPT when:
  - Build context excludes VCS data, env files and local build outputs
  - Dockerfile copies specific paths only
  - Build context created in an empty directory by CI
Exceptions:
  - Contexts built from a clean directory.
Full procedure and acceptance criteria: `qualityguard rules explain INF-DOC-004`

## INF-DOC-005 No secrets baked into image layers
critical | conditional | fix risk moderate | autofix none | requires: containers
Intent: Secrets passed via ARG, ENV or COPY persist in image history.
Checks:
  - Search Dockerfiles for secret ARG, ENV, COPY of key files; check build secrets mounts are used.
Mode: ai-assisted. Look in: ARG and ENV instructions in Dockerfile* with names such as TOKEN, SECRET, PASSWORD, KEY, API_KEY, CREDENTIALS | COPY or ADD of key or credential files (.env, *.pem, *.key, id_rsa, service-account*.json, .npmrc with tokens) | RUN --mount=type=secret usage
FAIL when:
  - ARG NPM_TOKEN followed by RUN npm install that uses it
  - COPY .env /app/.env in the Dockerfile
  - ENV API_KEY=... with a literal value
PASS/ACCEPT when:
  - No secret value is set through ARG, ENV or COPY, and build-time secrets use secret mounts
  - RUN --mount=type=secret,id=... for build-time secrets
  - Runtime secrets injected by the orchestrator, not baked in
  - Non-secret build arguments such as VERSION
Exceptions:
  - Public non-secret build arguments.
Full procedure and acceptance criteria: `qualityguard rules explain INF-DOC-005`

## INF-DOC-006 Signal handling and init in containers
low | recommendation | fix risk moderate | autofix none | requires: containers
Intent: Shell-form entrypoints swallow SIGTERM and prevent graceful shutdown.
Checks:
  - Check exec-form ENTRYPOINT or CMD or an init process forwards signals.
Mode: ai-assisted. Look in: ENTRYPOINT and CMD instructions in Dockerfile*, in both shell form (no JSON array) and exec form | init settings: --init in compose (init: true), tini or dumb-init installed in the image, STOPSIGNAL instructions
FAIL when:
  - CMD npm start (shell form) with no init process and no exec
  - ENTRYPOINT ./start.sh that runs the app without exec and without init
PASS/ACCEPT when:
  - The app process receives SIGTERM directly or via an init process
  - Exec-form ENTRYPOINT with the app as PID 1
  - Shell form with exec at the start of the script
  - Init process (tini, dumb-init, init: true)
Exceptions:
  - Short-lived batch images.
Full procedure and acceptance criteria: `qualityguard rules explain INF-DOC-006`
