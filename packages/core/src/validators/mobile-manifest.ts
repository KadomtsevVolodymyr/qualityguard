import type { StaticValidator, ValidatorHit } from "./types.js";
import {
  androidMainManifests,
  attributeValue,
  blankXmlComments,
  hasDetection,
  iosInfoPlists,
  plistBoolean,
  xmlElements
} from "./mobile-util.js";

const componentNames = ["activity", "activity-alias", "service", "receiver", "provider"];

export const mobileManifestDebuggable: StaticValidator = {
  ruleId: "MOB-REL-001",
  adapter: "android",
  supports: (manifest) => hasDetection(manifest, "android"),
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const file of androidMainManifests(context.manifest)) {
      const text = blankXmlComments(await context.readFile(file));
      for (const app of xmlElements(text, ["application"])) {
        if (attributeValue(app.attrs, "android:debuggable") !== "true") continue;
        hits.push({
          location: { file, line: app.line },
          observed: "Main application manifest sets android:debuggable to true.",
          evidence: `<application android:debuggable="true"> at ${file}:${app.line}`,
          confidence: "high"
        });
      }
    }
    return hits;
  }
};

export const mobileCleartextTraffic: StaticValidator = {
  ruleId: "MOB-REL-002",
  adapter: "android",
  supports: (manifest) => hasDetection(manifest, "android", "ios"),
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const file of androidMainManifests(context.manifest)) {
      const text = blankXmlComments(await context.readFile(file));
      for (const app of xmlElements(text, ["application"])) {
        if (attributeValue(app.attrs, "android:usesCleartextTraffic") !== "true") continue;
        hits.push({
          location: { file, line: app.line },
          observed: "Main application manifest permits cleartext traffic.",
          evidence: `android:usesCleartextTraffic="true" at ${file}:${app.line}`,
          confidence: "high"
        });
      }
    }
    for (const file of iosInfoPlists(context.manifest)) {
      const text = blankXmlComments(await context.readFile(file));
      const found = plistBoolean(text, "NSAllowsArbitraryLoads");
      if (found?.value !== "true") continue;
      const line = text.slice(0, found.index).split("\n").length;
      hits.push({
        location: { file, line },
        observed: "Info.plist disables App Transport Security globally (NSAllowsArbitraryLoads is true).",
        evidence: `NSAllowsArbitraryLoads true at ${file}:${line}`,
        confidence: "high"
      });
    }
    return hits;
  }
};

export const mobileAllowBackup: StaticValidator = {
  ruleId: "MOB-REL-003",
  adapter: "android",
  supports: (manifest) => hasDetection(manifest, "android"),
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const file of androidMainManifests(context.manifest)) {
      const text = blankXmlComments(await context.readFile(file));
      for (const app of xmlElements(text, ["application"])) {
        if (attributeValue(app.attrs, "android:allowBackup") !== undefined) continue;
        hits.push({
          location: { file, line: app.line },
          observed: "Main application manifest does not set android:allowBackup, so the platform default applies.",
          evidence: `<application> without android:allowBackup at ${file}:${app.line}`,
          confidence: "medium"
        });
      }
    }
    return hits;
  }
};

const isLauncherComponent = (body: string): boolean =>
  /android\.intent\.action\.MAIN/.test(body) && /android\.intent\.category\.LAUNCHER/.test(body);

export const mobileExportedComponents: StaticValidator = {
  ruleId: "MOB-REL-004",
  adapter: "android",
  supports: (manifest) => hasDetection(manifest, "android"),
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const file of androidMainManifests(context.manifest)) {
      const text = blankXmlComments(await context.readFile(file));
      for (const component of xmlElements(text, componentNames)) {
        const exported = attributeValue(component.attrs, "android:exported");
        const hasFilter = /<intent-filter[\s>]/.test(component.body);
        if (exported === undefined && hasFilter) {
          hits.push({
            location: { file, line: component.line },
            observed: `<${component.name}> declares an intent-filter without an explicit android:exported.`,
            evidence: `<${component.name}> with <intent-filter> and no android:exported at ${file}:${component.line}`,
            confidence: "high"
          });
          continue;
        }
        if (exported !== "true") continue;
        if (attributeValue(component.attrs, "android:permission") !== undefined) continue;
        if (isLauncherComponent(component.body)) continue;
        hits.push({
          location: { file, line: component.line },
          observed: `<${component.name}> is exported to any app without an android:permission guard.`,
          evidence: `<${component.name} android:exported="true"> without android:permission at ${file}:${component.line}`,
          confidence: "medium"
        });
      }
    }
    return hits;
  }
};

export const mobileManifestValidators: readonly StaticValidator[] = [
  mobileManifestDebuggable,
  mobileCleartextTraffic,
  mobileAllowBackup,
  mobileExportedComponents
];
