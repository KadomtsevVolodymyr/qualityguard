import type { Rule } from "./rule-schema.js";
import type { ProjectManifest } from "./discovery.js";
import { capabilityNames } from "./capabilities.js";

export type Applicability =
  | { status: "applicable"; reason: string }
  | { status: "not-applicable"; reason: string }
  | { status: "unknown"; reason: string };

const platformTechnologies: Record<string, string[]> = {
  ios: ["ios", "swift", "flutter", "react-native", "expo"],
  android: ["android", "flutter", "react-native", "expo"],
  mobile: ["ios", "android", "swift", "flutter", "react-native", "expo"],
  web: ["react", "nextjs", "vue", "angular", "svelte"],
  backend: ["nestjs", "express", "python", "fastapi", "django"],
  infrastructure: ["docker", "kubernetes", "terraform", "github-actions", "gitlab-ci"],
  ci: ["github-actions", "gitlab-ci"]
};

const platformCapabilities: Record<string, string[]> = {
  web: ["webUi"],
  backend: ["httpServer"],
  mobile: ["mobileApp"],
  infrastructure: ["containers", "kubernetes", "ciPipeline"],
  ci: ["ciPipeline"]
};

export function evaluateApplicability(rule: Rule, manifest: ProjectManifest): Applicability {
  const detected = new Set(manifest.detections.map((d) => d.technology));
  const capabilities = new Set(manifest.capabilities.map((c) => c.name));

  if (!rule.technologies.includes("universal") && !rule.technologies.some((t) => detected.has(t))) {
    return { status: "not-applicable", reason: `none of the required technologies detected (${rule.technologies.join(", ")})` };
  }
  const platformHit = rule.platforms.some((p) => p === "universal" || (platformTechnologies[p] ?? [p]).some((t) => detected.has(t)) || (platformCapabilities[p] ?? []).some((c) => capabilities.has(c)));
  if (!platformHit) {
    return { status: "not-applicable", reason: `no detected target for platforms ${rule.platforms.join(", ")}` };
  }
  for (const cap of rule.requires) {
    if (capabilityNames.has(cap) && !capabilities.has(cap)) {
      return { status: "not-applicable", reason: `required capability ${cap} not detected` };
    }
  }
  if (rule.agentConditions.length > 0) {
    return { status: "unknown", reason: `conditions the agent must evaluate: ${rule.agentConditions.join("; ")}` };
  }
  return { status: "applicable", reason: "all evaluable applicability conditions are satisfied by detected evidence" };
}

