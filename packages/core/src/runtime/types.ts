export type RuntimeState = "PASS" | "FAIL" | "BLOCKED";

export interface RuntimeResult {
  checkId: string;
  ruleIds: string[];
  state: RuntimeState;
  evidence: string;
  durationMs: number;
  partial?: boolean;
}

export const defaultAllowedHosts: readonly string[] = ["localhost", "127.0.0.1", "::1"];

export function hostnameOf(url: URL): string {
  const h = url.hostname.toLowerCase();
  return h.startsWith("[") && h.endsWith("]") ? h.slice(1, -1) : h;
}

export function isHostAllowed(url: URL, allowHosts: readonly string[] | undefined): boolean {
  const allowed = (allowHosts ?? defaultAllowedHosts).map((h) => h.toLowerCase().replace(/^\[|\]$/g, ""));
  return allowed.includes(hostnameOf(url));
}

export function blocked(checkId: string, ruleIds: string[], evidence: string, startedAt = Date.now()): RuntimeResult {
  return { checkId, ruleIds, state: "BLOCKED", evidence, durationMs: Date.now() - startedAt };
}
