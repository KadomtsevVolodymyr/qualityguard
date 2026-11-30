import type { StaticValidator } from "./types.js";
import { serverSecretTokens, serverCommittedEnvFiles } from "./server-secrets.js";
import {
  serverCorsWildcardCredentials,
  serverCookieFlags,
  serverInnerHtmlSink,
  serverDangerouslySetInnerHtml,
  serverEvalRequestData,
  serverExpressSecurityHeaders
} from "./server-web.js";
import { serverSqlInterpolation, serverJwtUnsafeVerify, serverWeakPasswordHash, serverTlsVerificationDisabled } from "./server-backend.js";
import { serverDockerRootUser, serverDockerLatestTag, serverDockerSecretLayers } from "./server-docker.js";
import {
  serverGithubUnpinnedAction,
  serverGithubWriteAllPermissions,
  serverGithubPullRequestTarget,
  serverGithubSecretEcho
} from "./server-ci.js";
import { serverK8sPrivilegedWorkload, serverTerraformPublicStorage, serverDebugModeProduction } from "./server-platform.js";

export const serverValidators: readonly StaticValidator[] = [
  serverSecretTokens,
  serverCommittedEnvFiles,
  serverCorsWildcardCredentials,
  serverCookieFlags,
  serverInnerHtmlSink,
  serverDangerouslySetInnerHtml,
  serverEvalRequestData,
  serverExpressSecurityHeaders,
  serverSqlInterpolation,
  serverJwtUnsafeVerify,
  serverWeakPasswordHash,
  serverTlsVerificationDisabled,
  serverDockerRootUser,
  serverDockerLatestTag,
  serverDockerSecretLayers,
  serverGithubUnpinnedAction,
  serverGithubWriteAllPermissions,
  serverGithubPullRequestTarget,
  serverGithubSecretEcho,
  serverK8sPrivilegedWorkload,
  serverTerraformPublicStorage,
  serverDebugModeProduction
];
