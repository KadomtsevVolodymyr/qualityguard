# Kubernetes guidance for QualityGuard

Verify API versions, field names and admission labels against current Kubernetes docs before reporting.

## Where the code lives
- Manifests: `k8s/`, `kubernetes/`, `manifests/`, `deploy/`; files with `apiVersion:` and `kind:`.
- Helm: `Chart.yaml`, `values*.yaml`, `templates/`. Kustomize: `kustomization.yaml`, `overlays/`.
- Secrets: `kind: Secret`, `SealedSecret`, `ExternalSecret`, `SecretStore`.
- Policies: `NetworkPolicy`, `Role`, `RoleBinding`, `ClusterRoleBinding`, `ServiceAccount`, Kyverno and Gatekeeper policy files.

## Pod security
- Set `securityContext` at pod level: `runAsNonRoot: true`, `seccompProfile: {type: RuntimeDefault}`.
- Container level: `allowPrivilegeEscalation: false`, `readOnlyRootFilesystem: true` (with `emptyDir` for writable paths), `capabilities: {drop: [ALL]}`.
- `privileged: true`, `hostNetwork: true`, `hostPID: true`, `hostPath` volumes to sensitive paths are critical findings unless documented (for example node agents).
- Pod Security Admission: namespace labels `pod-security.kubernetes.io/enforce: restricted` (or `baseline` with a reason). Absence on app namespaces is a finding.
- Valid alternative: equivalent controls enforced by Kyverno or Gatekeeper policies in the repo.

## Images and workloads
- Image tags pinned to versions or digests; `:latest` and `imagePullPolicy` inconsistencies are findings.
- Resource requests and limits on every container (`resources.requests`, `resources.limits.memory`).
- Liveness and readiness probes: separate endpoints; readiness may depend on dependencies, liveness must not.
- `terminationGracePeriodSeconds` and a `preStop` hook for graceful shutdown when the app needs drain time.
- `automountServiceAccountToken: false` on pods that do not call the API.
- Use dedicated ServiceAccounts; `default` service account bindings are findings.

## RBAC
- Avoid `cluster-admin` bindings for workloads; avoid wildcard verbs and resources (`"*"`) in `Role` and `ClusterRole`.
- `secrets` `get`/`list` permissions are high-risk; scope by `resourceNames` where possible.
- `ClusterRoleBinding` for application service accounts is a finding unless required.

## Network
- `NetworkPolicy` default deny per namespace, then explicit allows. Requires a CNI that enforces policies; absence on multi-tenant clusters is a finding.
- Services of type `LoadBalancer` or `NodePort` for internal services are findings.
- Ingress TLS: `tls:` section with a secret, redirect HTTP to HTTPS. Verify the ingress controller annotations.

## Secrets
- Do not commit `kind: Secret` with real `data`/`stringData`. Use External Secrets, Sealed Secrets, CSI Secret Store driver, or cloud secret managers.
- Environment variables sourced from Secrets are acceptable; mounted files with restricted `defaultMode` are preferred for certificates.
- Enable encryption at rest for Secret objects (API server `EncryptionConfiguration`) on self-managed clusters; managed clusters document this.

## Config and rollout
- `Deployment` strategy: `RollingUpdate` with `maxUnavailable` set; `PodDisruptionBudget` for stateful or critical services.
- `HorizontalPodAutoscaler` with metrics; `minReplicas` at least 2 for production services with availability targets.
- Helm values: secrets should not be in `values.yaml`; check `--set` in CI scripts.

## Database and migrations
- Run schema migrations as a `Job` or init step with `backoffLimit`, not in every replica's startup.
- Connection pool size per pod times replicas must fit database limits (see the postgresql and mysql adapters).

## Logging and observability
- Logs to stdout/stderr; sidecar log shippers are valid when documented.
- Prometheus annotations or ServiceMonitor resources for metrics endpoints; metrics endpoints should not be publicly routed.

## Common false positives
- `hostPath` for node-level DaemonSets such as log collectors, with documented reasons.
- Dev overlays in `overlays/dev` with relaxed settings, when production overlays are strict.
- Example manifests in `docs/` or `examples/`.

## Verify against current docs
- Pod Security Standards level definitions and Kubernetes version support.
- Gateway API versus Ingress resource support in the cluster.
