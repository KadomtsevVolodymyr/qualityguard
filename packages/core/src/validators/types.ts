import type { ProjectManifest } from "../discovery.js";
import type { FindingLocation } from "../finding.js";
import type { ConfidenceLevel } from "../finding.js";

export interface ValidatorHit {
  location: FindingLocation;
  observed: string;
  evidence: string;
  confidence: ConfidenceLevel;
}

export interface ValidatorContext {
  manifest: ProjectManifest;
  readFile(relativePath: string): Promise<string>;
}

export interface StaticValidator {
  ruleId: string;
  adapter: string;
  parsing?: "ast" | "structured" | "pattern";
  supports(manifest: ProjectManifest): boolean;
  run(context: ValidatorContext): Promise<ValidatorHit[]>;
}
