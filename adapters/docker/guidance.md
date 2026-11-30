# Docker guidance for QualityGuard

Verify instruction behavior and flag names against current Docker docs before reporting.

## Where the code lives
- Images: `Dockerfile`, `Dockerfile.*`, `build/` contexts, `.dockerignore`.
- Orchestration: `docker-compose*.yml`, `compose*.yaml`, `docker-bake.hcl`.
- CI build steps: `.github/workflows/*.yml`, `.gitlab-ci.yml` (`docker build`, `docker/build-push-action`).
- Environment files passed to containers: `.env`, `env_file:` entries.

## Image build hardening
- Pin base images by version and ideally digest (`FROM node:22-alpine@sha256:...`); `latest` or untagged `FROM` is a finding.
- Multi-stage builds keep build tools and secrets out of the final stage. Check that the last stage does not copy source trees, `.git`, or `.env`.
- `.dockerignore` must exclude `.git`, `.env*`, `node_modules` for host-built artifacts, and key files.
- Run as non-root: `USER <uid>:<gid>` (numeric is preferred) in the final stage. A missing `USER` leaves root.
- `apt-get install` without `--no-install-recommends` and without cleaning `/var/lib/apt/lists` is a size finding, not security.
- Use `COPY` over `ADD` unless extracting archives intentionally; `ADD` from remote URLs is a finding.
- Secrets at build time: use `RUN --mount=type=secret,id=...` and never `ARG` or `ENV` for credentials (they persist in image history).
- `curl | sh` installs without checksum verification are findings.

## Runtime configuration
- `HEALTHCHECK` instruction or orchestrator probes; Compose `healthcheck:` block with a bounded `timeout` and `retries`.
- Read-only root filesystem where possible: Compose `read_only: true` with `tmpfs` for writable paths.
- Drop capabilities: `cap_drop: [ALL]` and `security_opt: [no-new-privileges:true]`. Adding `privileged: true` is a critical finding unless the workload needs host access and this is documented.
- Do not mount `/var/run/docker.sock` into application containers; it grants root on the host.
- Ports: publish only needed ports; bind to `127.0.0.1:` for local-only services. Databases published to `0.0.0.0` are findings.
- Resource limits: `mem_limit`, `cpus` or `deploy.resources.limits` for services in shared hosts.
- `restart: unless-stopped` or `always` for long-running services; `restart` on one-shot jobs is a finding.

## Secrets and config
- Secrets must not be committed in Compose `environment:` with real values; use `env_file` outside git, Docker secrets (`secrets:`) or the orchestrator's secret store.
- Default passwords in Compose files (`POSTGRES_PASSWORD: postgres`) are findings unless the file is clearly for local development only.

## Logging
- Default logging driver writes to json-file; set `max-size` and `max-file` to bound disk use.
- Application logs go to stdout/stderr; file logs inside the container are a finding for orchestrated deployments.

## Networking
- Compose services share a default network; use separate networks for databases and public services when the stack has both.
- `network_mode: host` removes isolation; document the reason.

## Common false positives
- `FROM scratch` or distroless images that have no shell; `USER` is still required when they use a non-root static binary.
- Development-only compose files (`docker-compose.dev.yml`) with local default credentials, when not deployed.
- Build-stage `ARG` values that are not secrets (versions, URLs).

## Verify against current docs
- BuildKit secret mount syntax and Compose schema keys (`read_only`, `cap_drop`, `security_opt`).
