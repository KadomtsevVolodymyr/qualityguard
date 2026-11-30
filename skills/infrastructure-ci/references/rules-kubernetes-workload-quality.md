# kubernetes-workload-quality: rule instructions

Generated from the rule registry. Do not edit by hand.

## INF-KUB-001 Resource requests and limits on workloads
medium | conditional | fix risk moderate | autofix none | requires: kubernetes
Intent: Pods without requests cause bad scheduling and no limits allow noisy neighbors.
Checks:
  - Check containers set CPU and memory requests and memory limits.
Mode: ai-assisted. Look in: Workload manifests: kind: Deployment, StatefulSet, DaemonSet, Job, CronJob, Pod in *.yaml or Helm templates under templates/ | resources: blocks with requests and limits; LimitRange and ResourceQuota objects in the repo
FAIL when:
  - Container with no resources block
  - Memory request set with no memory limit on a workload that can leak
PASS/ACCEPT when:
  - Every container has cpu and memory requests and a memory limit or namespace default
  - requests and memory limit set per container
  - LimitRange providing defaults in the namespace
  - CPU limit intentionally omitted with a documented reason
Exceptions:
  - Namespaces with LimitRange defaults.
Full procedure and acceptance criteria: `qualityguard rules explain INF-KUB-001`

## INF-KUB-002 Liveness, readiness and startup probes
medium | conditional | fix risk low | autofix none | requires: kubernetes
Intent: Without probes traffic reaches pods that are starting or deadlocked.
Checks:
  - Check readiness gates traffic, liveness detects deadlock, and slow starts use startup probes.
Mode: ai-assisted. Look in: readinessProbe, livenessProbe, startupProbe blocks in container specs in manifests and Helm templates | Probe endpoints in app code: /health, /healthz, /ready, /live, /status routes
FAIL when:
  - Service Deployment with no readinessProbe
  - livenessProbe with initialDelaySeconds 0 on a slow-starting JVM app with no startupProbe
PASS/ACCEPT when:
  - Services have readiness probes gating traffic and liveness probes for deadlock detection
  - Probes defined in a shared Helm library chart
  - Startup probe covering a slow boot instead of a long initial delay on liveness
Exceptions:
  - Batch jobs and cron jobs.
Full procedure and acceptance criteria: `qualityguard rules explain INF-KUB-002`

## INF-KUB-003 Restrictive pod securityContext
high | conditional | fix risk moderate | autofix none | requires: kubernetes
Intent: Privileged and writable root containers expand blast radius.
Checks:
  - Check pods drop capabilities, disallow privilege escalation, and use read-only root filesystem where possible.
Mode: ai-assisted. Look in: securityContext blocks in pod or container specs: privileged, allowPrivilegeEscalation, readOnlyRootFilesystem, runAsNonRoot, capabilities drop and add, seccompProfile | Namespace labels: pod-security.kubernetes.io/enforce in namespace manifests
FAIL when:
  - privileged: true on an application container without documented need
  - No securityContext on an application workload with allowPrivilegeEscalation defaulting to true
PASS/ACCEPT when:
  - Application containers drop capabilities, disallow privilege escalation and run with restricted settings
  - Namespace enforce label set to restricted
  - Container with drop ALL capabilities and allowPrivilegeEscalation false
  - System-level agent with documented privilege need
Exceptions:
  - System-level agents.
Full procedure and acceptance criteria: `qualityguard rules explain INF-KUB-003`

## INF-KUB-004 Replicas and PodDisruptionBudget for availability
medium | recommendation | fix risk moderate | autofix none | requires: kubernetes
Intent: A single replica or no disruption budget takes the service down during node maintenance.
Checks:
  - Check production deployments run multiple replicas with a PDB and anti-affinity or spread constraints.
Mode: ai-assisted. Look in: replicas: in Deployment and StatefulSet manifests and Helm values (values-production.yaml, replicaCount) | PodDisruptionBudget objects (kind: PodDisruptionBudget), topologySpreadConstraints, podAntiAffinity, HorizontalPodAutoscaler minReplicas
FAIL when:
  - Production Deployment with replicas: 1 and no PodDisruptionBudget
  - Two replicas on a single node with no anti-affinity
PASS/ACCEPT when:
  - Production workloads run more than one replica with a PDB and spread constraints
  - HPA minReplicas of two or more with PDB
  - Singleton leader-elected controller with documented failover
Exceptions:
  - Singleton workloads such as leader-elected controllers with fast failover.
Full procedure and acceptance criteria: `qualityguard rules explain INF-KUB-004`

## INF-KUB-005 Sensitive values use Secrets, not ConfigMaps
high | conditional | fix risk moderate | autofix none | requires: kubernetes
Intent: ConfigMaps are not designed for credentials and are broadly readable.
Checks:
  - Search ConfigMaps and manifests for passwords, tokens and keys.
Mode: ai-assisted. Look in: kind: ConfigMap manifests and Helm values rendered into ConfigMap data | Keys in ConfigMap data named password, passwd, token, secret, apiKey, api_key, privateKey, dsn, connectionString, credentials, or values that look like credentials | envFrom: configMapRef and env valueFrom configMapKeyRef in workloads
FAIL when:
  - DATABASE_PASSWORD in a ConfigMap data block
  - Connection string with embedded password in a ConfigMap
PASS/ACCEPT when:
  - No credential appears in ConfigMaps and credentials come from Secret objects or an external store
  - Credentials in Secret objects or referenced via External Secrets, Sealed Secrets or CSI secrets store
  - Non-secret identifiers such as public client ids
Exceptions:
  - Non-secret public identifiers.
Full procedure and acceptance criteria: `qualityguard rules explain INF-KUB-005`

## INF-KUB-006 No latest image tags in manifests
medium | conditional | fix risk low | autofix none | requires: kubernetes
Intent: The latest tag makes rollouts and rollbacks non-deterministic.
Checks:
  - Check manifests reference immutable tags or digests.
Mode: ai-assisted. Look in: image: fields in Deployment, StatefulSet, DaemonSet, Job, CronJob, Pod manifests and Helm templates | Kustomize images transformers, Helm values image.tag, CI steps that substitute image tags at deploy time
FAIL when:
  - image: myapp:latest in a production manifest
  - image: nginx with no tag and imagePullPolicy Always
PASS/ACCEPT when:
  - Every image reference is an immutable tag or digest tied to a build
  - Image with immutable build tag such as a git SHA
  - Image referenced by digest
  - Tag substituted at deploy time by CI with a build identifier
Exceptions:
  - Local dev overlays.
Full procedure and acceptance criteria: `qualityguard rules explain INF-KUB-006`

## INF-KUB-007 Graceful termination configuration
medium | conditional | fix risk low | autofix none | requires: kubernetes
Intent: Short grace periods kill in-flight requests during rolling updates.
Checks:
  - Check terminationGracePeriodSeconds and preStop hooks allow endpoint removal and request draining.
Mode: ai-assisted. Look in: terminationGracePeriodSeconds in pod specs (default 30 if unset) | lifecycle: preStop hooks in container specs; SIGTERM handling in app code (process.on('SIGTERM'), signal.signal, Dart ProcessSignal, Go signal.Notify) and drain or shutdown logic
FAIL when:
  - Grace period 5 seconds on an API with long requests and no SIGTERM handler
  - No SIGTERM handling so requests are cut off at shutdown
PASS/ACCEPT when:
  - Grace period covers the app's drain time and in-flight requests complete during rollouts
  - preStop sleep followed by app drain within grace period
  - Application SIGTERM handler that drains and exits within the grace period
Exceptions:
  - Stateless batch pods.
Full procedure and acceptance criteria: `qualityguard rules explain INF-KUB-007`

## INF-KUB-008 Network policies limit pod traffic
medium | recommendation | fix risk moderate | autofix none | requires: kubernetes
Intent: Flat cluster networking lets any compromised pod reach every service.
Checks:
  - Check namespaces define default-deny with explicit allows.
Mode: ai-assisted. Look in: kind: NetworkPolicy manifests in the repo, policyTypes fields, podSelector: {} with empty ingress or egress | Service mesh config: Istio AuthorizationPolicy, PeerAuthentication, Linkerd policy resources, mesh enabled annotations on namespaces
FAIL when:
  - No NetworkPolicy objects in any namespace in a cluster with a CNI that supports them
  - Ingress allowed from all namespaces with podSelector: {} and no restriction
PASS/ACCEPT when:
  - Each namespace defaults to deny and allows only the required paths
  - Default-deny NetworkPolicy plus explicit allows
  - Service mesh authorization policies enforcing the same paths
  - Policies managed in a separate cluster-config repository with a reference
Exceptions:
  - Clusters where a service mesh enforces policy.
Full procedure and acceptance criteria: `qualityguard rules explain INF-KUB-008`

## INF-KUB-009 Autoscaling configured with sane bounds
low | optional | fix risk moderate | autofix none | requires: kubernetes
Intent: Autoscalers without min and max bounds can scale to zero or to cost spikes.
Checks:
  - Check HPA targets, min and max replicas and metrics fit the workload.
Mode: ai-assisted. Look in: kind: HorizontalPodAutoscaler and autoscaling/v2 manifests, minReplicas and maxReplicas fields | KEDA ScaledObject resources, Cloud Run or cloud autoscaler settings in infrastructure code
FAIL when:
  - HPA with minReplicas: 0 for a service that receives traffic
  - HPA with no maxReplicas (required by the API, so verify the manifest)
  - maxReplicas set far above cluster capacity
PASS/ACCEPT when:
  - Autoscalers have bounded min and max replicas and metrics suited to the workload
  - HPA with minReplicas, maxReplicas and CPU or custom metric targets
  - KEDA ScaledObject with bounds
  - Fixed-size workload with no autoscaler
Exceptions:
  - Fixed-size workloads.
Full procedure and acceptance criteria: `qualityguard rules explain INF-KUB-009`

## OBS-HLT-001 Separate liveness and readiness endpoints
medium | conditional | fix risk low | autofix none | requires: httpServer
Intent: Using one check for both causes needless restarts or traffic to unready instances.
Checks:
  - Check liveness reports process health and readiness reports ability to serve.
Mode: ai-assisted. Look in: health routes: /health, /healthz, /livez, /readyz, /ready, /status | probe definitions in manifests: livenessProbe, readinessProbe, startupProbe in Kubernetes YAML, Helm templates, Cloud Run or ECS health check config | health middleware: terminus, healthcheck packages, actuator health groups
FAIL when:
  - Liveness probe calls a database or other dependency
  - Same endpoint serves liveness and readiness with dependency checks in both
PASS/ACCEPT when:
  - Liveness reflects process health only, readiness reflects ability to serve, and manifests use the matching paths
  - Platform with a single combined health concept (per exceptions)
  - Managed platform health check configured by the platform itself
Runtime check: In a test environment, stop the database and confirm liveness keeps returning 200 while readiness returns non-200, with no restart loop.
Exceptions:
  - Platforms with a single combined health concept.
Full procedure and acceptance criteria: `qualityguard rules explain OBS-HLT-001`

## OBS-SHD-001 Graceful shutdown on SIGTERM
medium | conditional | fix risk moderate | autofix none | requires: none | confirm: Process is long-lived: HTTP server, worker, consumer or daemon
Intent: Abrupt termination drops in-flight requests and corrupts jobs.
Checks:
  - Check the process handles SIGTERM by stopping new work and finishing in-flight work within a deadline.
Mode: ai-assisted. Look in: signal handlers: SIGTERM, SIGINT, process.on('SIGTERM'), signal.signal, signal handling in Go signal.Notify, Runtime shutdown hooks | shutdown calls: server.close, app.close, stop consumer, graceful shutdown functions | terminationGracePeriodSeconds and stop timeout settings in Kubernetes or container config
FAIL when:
  - No SIGTERM handling, so the process exits immediately with requests in flight
  - Shutdown handler exits without waiting for in-flight work
PASS/ACCEPT when:
  - SIGTERM stops new work, drains in-flight work within a deadline, and exits before the platform kill timeout
  - Framework that handles SIGTERM drain by default and is configured to do so
  - Stateless idempotent batch jobs (per exceptions)
Runtime check: Start a slow request, send SIGTERM to the process, and confirm the request completes with 200 before the process exits.
Exceptions:
  - Stateless idempotent batch jobs.
Full procedure and acceptance criteria: `qualityguard rules explain OBS-SHD-001`
