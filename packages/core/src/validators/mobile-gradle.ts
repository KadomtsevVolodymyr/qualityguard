import type { ProjectManifest } from "../discovery.js";
import type { StaticValidator, ValidatorContext, ValidatorHit } from "./types.js";
import { blankComments, closingIndex, hasDetection, lineOf } from "./mobile-util.js";

const androidGradleFiles = (manifest: ProjectManifest): string[] =>
  manifest.sourceFiles.filter((f) => f.endsWith("build.gradle") && !/(^|\/)(debug|profile|test)\//.test(f));

async function androidGradleTexts(context: ValidatorContext): Promise<Array<{ file: string; text: string }>> {
  const out: Array<{ file: string; text: string }> = [];
  for (const file of androidGradleFiles(context.manifest)) {
    const text = blankComments(await context.readFile(file));
    if (/\bandroid\s*\{/.test(text)) out.push({ file, text });
  }
  return out;
}

function releaseBlocks(text: string): Array<{ index: number; body: string }> {
  return [...text.matchAll(/\brelease\s*\{/g)].flatMap((match) => {
    const open = (match.index ?? 0) + match[0].length - 1;
    const close = closingIndex(text, open);
    if (close < 0) return [];
    return [{ index: match.index ?? 0, body: text.slice(open, close) }];
  });
}

export const mobileReleaseSigning: StaticValidator = {
  ruleId: "MOB-REL-005",
  adapter: "android",
  supports: (manifest) => hasDetection(manifest, "android", "flutter"),
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const { file, text } of await androidGradleTexts(context)) {
      for (const block of releaseBlocks(text)) {
        const signing = /signingConfig\s*=?\s*signingConfigs\s*\.\s*debug\b/.exec(block.body);
        if (!signing) continue;
        const line = lineOf(text, block.index + signing.index);
        hits.push({
          location: { file, line },
          observed: "Release build type is signed with the debug signing config.",
          evidence: `release buildType uses signingConfigs.debug at ${file}:${line}`,
          confidence: "high"
        });
      }
    }
    return hits;
  }
};

export const mobileMinifyRelease: StaticValidator = {
  ruleId: "MOB-REL-007",
  adapter: "android",
  supports: (manifest) => hasDetection(manifest, "android", "flutter"),
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const { file, text } of await androidGradleTexts(context)) {
      for (const block of releaseBlocks(text)) {
        if (/\b(minifyEnabled|isMinifyEnabled)\s*=?\s*true\b/.test(block.body)) continue;
        const line = lineOf(text, block.index);
        hits.push({
          location: { file, line },
          observed: "Release build type does not enable minification (minifyEnabled true is absent).",
          evidence: `release buildType without minifyEnabled true at ${file}:${line}`,
          confidence: "high"
        });
      }
    }
    return hits;
  }
};

export const mobileTargetSdk: StaticValidator = {
  ruleId: "MOB-REL-009",
  adapter: "android",
  supports: (manifest) => hasDetection(manifest, "android", "flutter"),
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const { file, text } of await androidGradleTexts(context)) {
      const androidMatch = /\bandroid\s*\{/.exec(text);
      if (!androidMatch) continue;
      const open = androidMatch.index + androidMatch[0].length - 1;
      const close = closingIndex(text, open);
      if (close < 0) continue;
      const body = text.slice(open, close);
      const missing: string[] = [];
      if (!/\btargetSdk(Version)?\s*=?\s*\S/.test(body)) missing.push("targetSdk");
      if (!/\bcompileSdk(Version)?\s*=?\s*\S/.test(body)) missing.push("compileSdk");
      if (missing.length === 0) continue;
      const line = lineOf(text, androidMatch.index);
      hits.push({
        location: { file, line },
        observed: `android block does not declare ${missing.join(" or ")}.`,
        evidence: `android { } at ${file}:${line} without ${missing.join(", ")}`,
        confidence: "medium"
      });
    }
    return hits;
  }
};

export const mobileGradleValidators: readonly StaticValidator[] = [
  mobileReleaseSigning,
  mobileMinifyRelease,
  mobileTargetSdk
];
