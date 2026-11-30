# cloud-iac-least-privilege: rule instructions

Generated from the rule registry. Do not edit by hand.

## INF-IAC-001 Remote locked infrastructure state
medium | conditional | fix risk moderate | autofix none | requires: none | confirm: Project defines infrastructure with Terraform or OpenTofu that is applied to a shared environment
Intent: Local or unlocked state causes lost changes and concurrent applies.
Checks:
  - Check a remote backend with locking and encryption is configured.
Mode: ai-assisted. Look in: backend blocks in *.tf files (backend "s3", backend "gcs", backend "azurerm", backend "remote", cloud blocks) | Local state files: terraform.tfstate, terraform.tfstate.backup committed or present in the repo; .terraform directories
FAIL when:
  - No backend block (local state)
  - Committed terraform.tfstate with secrets
  - S3 backend with no dynamodb_table or lock setting
PASS/ACCEPT when:
  - Remote state with locking and encryption is configured in each root module
  - Terraform Cloud or HCP backend with locking
  - State managed by a platform service that provides locking and encryption
Exceptions:
  - Disposable sandbox stacks.
Full procedure and acceptance criteria: `qualityguard rules explain INF-IAC-001`

## INF-IAC-002 Least-privilege IAM, no wildcard grants
high | conditional | fix risk high | autofix none | requires: none | confirm: Project defines cloud IAM policies, roles or Kubernetes RBAC
Intent: Wildcard actions or resources turn any credential leak into full account compromise.
Checks:
  - Search IAM policies, roles and RBAC for star actions, star resources and admin attachments.
Mode: ai-assisted. Look in: IAM policy documents in *.tf, *.json, *.yaml: "Action": "*", "Resource": "*", actions ending in :*, google_project_iam_member with roles/owner or roles/editor, aws_iam_role_policy_attachment with AdministratorAccess | Kubernetes RBAC: ClusterRole and Role rules with verbs: ["*"], resources: ["*"], ClusterRoleBinding to cluster-admin
FAIL when:
  - "Action": "*" with "Resource": "*" attached to a workload role
  - roles/editor granted to a service account used by an app
  - ClusterRoleBinding of an app service account to cluster-admin
PASS/ACCEPT when:
  - Each identity's actions and resources are enumerated and no admin grant exists outside break-glass
  - Wildcard scoped to a resource ARN prefix with a restrictive condition
  - Break-glass admin role documented with approval and logging
Exceptions:
  - Break-glass admin roles with controls.
Full procedure and acceptance criteria: `qualityguard rules explain INF-IAC-002`

## INF-IAC-003 Storage buckets are not public by default
high | conditional | fix risk moderate | autofix none | requires: none | confirm: Project defines cloud storage buckets or containers
Intent: Public buckets are a frequent source of data leaks.
Checks:
  - Check buckets block public access unless serving intentionally public assets.
Mode: ai-assisted. Look in: Bucket resources: aws_s3_bucket, aws_s3_bucket_public_access_block, aws_s3_bucket_policy, google_storage_bucket, google_storage_bucket_iam_member with allUsers or allAuthenticatedUsers, azurerm_storage_account with allow_blob_public_access | Public markers: acl = "public-read", public_read, uniform_bucket_level_access = false, Principal "*"
FAIL when:
  - acl = "public-read" on a bucket holding user uploads
  - Bucket policy with Principal "*" and s3:GetObject on private data
  - allUsers granted objectViewer on a private data bucket
PASS/ACCEPT when:
  - Private data buckets block public access and deny anonymous reads
  - Public access block enabled on the bucket
  - Static website bucket fronted by CDN with origin access control
  - Access only through pre-signed URLs
Exceptions:
  - Static website or CDN origin buckets.
Full procedure and acceptance criteria: `qualityguard rules explain INF-IAC-003`

## INF-IAC-004 Separate environments and credentials
high | conditional | fix risk high | autofix none | requires: none | confirm: Project has more than one deployment environment (for example staging and production)
Intent: Shared accounts or credentials let a staging mistake damage production.
Checks:
  - Check environments use separate accounts or projects, state and credentials.
Mode: ai-assisted. Look in: Environment definitions: environments/, env/ folders, *.tfvars per environment, workspaces, Pulumi stacks, Helm values-staging.yaml and values-production.yaml, GitHub environment names | Provider or account config: provider blocks with profile, account id, project id per environment; credentials in CI environment secrets
FAIL when:
  - Staging and production share one account, one state file and one credential
  - Same project_id hard-coded for both environments
PASS/ACCEPT when:
  - Each environment has its own account or project, state and credentials
  - Separate AWS accounts or GCP projects per environment with separate state
  - Environment-scoped CI secrets with separate roles
Human evidence needed: Cloud organisation or account listing showing staging and production as separate accounts or projects, and the IAM bindings of the staging credentials.
Exceptions:
  - Small projects with a single environment.
Full procedure and acceptance criteria: `qualityguard rules explain INF-IAC-004`

## PRD-ENV-002 Production never uses test or development resources
high | conditional | fix risk moderate | autofix none | requires: none
Intent: Production pointing at sandbox payment keys or dev databases loses money or data.
Checks:
  - Check production config has no localhost, sandbox or test credentials.
Mode: ai-assisted. Look in: **/*.{ts,js,py,go,rb,php,java,kt,cs,dart,swift,json,yaml,yml,env,toml,plist,xcconfig,gradle} | localhost, 127.0.0.1, 10.0.2.2, *.test, *.local hosts in config | sandbox, staging and dev hosts in production config files | sk_test_, pk_test_, rk_test_ key prefixes and test webhook secrets | sandbox switches: sandbox: true, useSandbox, test mode flags
FAIL when:
  - Production config contains localhost, a sandbox host or a dev database
  - Production build uses test or sandbox credentials
PASS/ACCEPT when:
  - Production config and build settings reference only production endpoints and live keys
  - Intentional canary tests against sandbox systems (per exceptions)
  - Sandbox mode controlled by a verified environment switch that production builds set to off
Exceptions:
  - Intentional canary tests against sandbox systems.
Full procedure and acceptance criteria: `qualityguard rules explain PRD-ENV-002`

## CI-GHA-006 OIDC federation instead of long-lived cloud keys
high | recommendation | fix risk moderate | autofix none | requires: ciPipeline | confirm: Workflow deploys to a cloud provider (AWS, GCP, Azure or similar)
Intent: Static cloud keys in CI secrets are long-lived and hard to rotate.
Checks:
  - Check deploy jobs use OIDC role assumption where the provider supports it.
Mode: ai-assisted. Look in: permissions: id-token: write in workflows, aws-actions/configure-aws-credentials with role-to-assume, google-github-actions/auth with workload_identity_provider, azure/login with client-id and tenant-id | Long-lived key references: AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, GOOGLE_CREDENTIALS, service account JSON, AZURE_CREDENTIALS secrets in workflow env
FAIL when:
  - AWS_SECRET_ACCESS_KEY read from GitHub secrets in a deploy job
  - Service account JSON key stored as a repository secret and used for deployment
PASS/ACCEPT when:
  - Deploy jobs assume cloud roles via OIDC and no long-lived keys are stored in repository secrets
  - OIDC role assumption with id-token: write
  - Short-lived credentials minted per run by a secret manager
  - Provider without OIDC support, documented
Exceptions:
  - Providers without OIDC support.
Full procedure and acceptance criteria: `qualityguard rules explain CI-GHA-006`
