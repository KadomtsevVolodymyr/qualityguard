import type { ProjectManifest } from "../discovery.js";
import type { StaticValidator, ValidatorContext, ValidatorHit } from "./types.js";
import { dartFiles, hasDetection, iosInfoPlists, blankComments, plistString, readOptional } from "./mobile-util.js";

interface UsageRequirement {
  key: string;
  api: string;
  used: (dart: string) => boolean;
}

const hasImport = (dart: string, pkg: string): boolean => new RegExp(`package:${pkg}/`).test(dart);

const usageRequirements: UsageRequirement[] = [
  {
    key: "NSCameraUsageDescription",
    api: "camera",
    used: (dart) => hasImport(dart, "camera") || (hasImport(dart, "image_picker") && /ImageSource\s*\.\s*camera\b/.test(dart))
  },
  {
    key: "NSPhotoLibraryUsageDescription",
    api: "photo library",
    used: (dart) => hasImport(dart, "image_picker") && /ImageSource\s*\.\s*gallery\b/.test(dart)
  },
  {
    key: "NSLocationWhenInUseUsageDescription",
    api: "location",
    used: (dart) => hasImport(dart, "geolocator") || hasImport(dart, "location")
  },
  {
    key: "NSMicrophoneUsageDescription",
    api: "microphone",
    used: (dart) => hasImport(dart, "record") || hasImport(dart, "speech_to_text")
  },
  {
    key: "NSSpeechRecognitionUsageDescription",
    api: "speech recognition",
    used: (dart) => hasImport(dart, "speech_to_text")
  },
  {
    key: "NSFaceIDUsageDescription",
    api: "biometrics",
    used: (dart) => hasImport(dart, "local_auth")
  },
  {
    key: "NSContactsUsageDescription",
    api: "contacts",
    used: (dart) => hasImport(dart, "flutter_contacts") || hasImport(dart, "contacts_service")
  }
];

async function dartCorpus(context: ValidatorContext): Promise<string> {
  const parts: string[] = [];
  for (const file of dartFiles(context.manifest)) parts.push(blankComments(await context.readFile(file)));
  return parts.join("\n");
}

export const mobileUsageDescriptions: StaticValidator = {
  ruleId: "MOB-PLT-005",
  adapter: "ios",
  supports: (manifest) => hasDetection(manifest, "ios", "flutter"),
  async run(context) {
    const hits: ValidatorHit[] = [];
    const dart = await dartCorpus(context);
    const required = usageRequirements.filter((req) => req.used(dart));
    if (required.length === 0) return hits;
    for (const file of iosInfoPlists(context.manifest)) {
      const text = await context.readFile(file);
      const closing = text.lastIndexOf("</dict>");
      const closingLine = closing < 0 ? 1 : text.slice(0, closing).split("\n").length;
      for (const req of required) {
        const found = plistString(text, req.key);
        if (found === undefined) {
          hits.push({
            location: { file, line: closingLine },
            observed: `Info.plist lacks ${req.key}, but Dart code uses the ${req.api} API.`,
            evidence: `${req.key} missing in ${file}; ${req.api} API imported or used in Dart sources`,
            confidence: "medium"
          });
        } else if (found.value.trim() === "") {
          const line = text.slice(0, found.index).split("\n").length;
          hits.push({
            location: { file, line },
            observed: `${req.key} is present but empty.`,
            evidence: `${req.key} with empty <string> at ${file}:${line}`,
            confidence: "high"
          });
        }
      }
    }
    return hits;
  }
};

const requiredReasonUsage = /\b(UserDefaults|NSUserDefaults|systemUptime|mach_absolute_time|volumeAvailableCapacity\w*|systemFreeSize|NSFileCreationDate|NSFileModificationDate|creationDate|contentModificationDate|activeInputModes|advertisingIdentifier|ASIdentifierManager)\b/;

export const mobilePrivacyManifest: StaticValidator = {
  ruleId: "MOB-REL-010",
  adapter: "ios",
  supports: (manifest) => hasDetection(manifest, "ios"),
  async run(context) {
    const hits: ValidatorHit[] = [];
    const nativeFiles = context.manifest.sourceFiles.filter((f) => /\.(swift|m|mm)$/.test(f));
    let needsManifest: string | undefined;
    for (const f of nativeFiles) {
      const text = await context.readFile(f).catch(() => "");
      const m = requiredReasonUsage.exec(text);
      if (m) {
        needsManifest = `${f} uses ${m[0]}`;
        break;
      }
    }
    for (const file of iosInfoPlists(context.manifest)) {
      const plist = await context.readFile(file).catch(() => "");
      if (needsManifest === undefined && /NSUserTrackingUsageDescription/.test(plist)) needsManifest = `${file} declares tracking`;
    }
    if (needsManifest === undefined) return hits;
    for (const file of iosInfoPlists(context.manifest)) {
      const dir = file.includes("/") ? file.slice(0, file.lastIndexOf("/") + 1) : "";
      const privacy = await readOptional(context, `${dir}PrivacyInfo.xcprivacy`);
      if (privacy !== undefined) continue;
      hits.push({
        location: { file, line: 1 },
        observed: "No PrivacyInfo.xcprivacy found next to the iOS Info.plist.",
        evidence: `${dir}PrivacyInfo.xcprivacy not found; ${needsManifest}`,
        confidence: "medium"
      });
    }
    return hits;
  }
};

export const mobileIosValidators: readonly StaticValidator[] = [mobileUsageDescriptions, mobilePrivacyManifest];
