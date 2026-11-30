import type { StaticValidator } from "./types.js";
import { mobileManifestValidators } from "./mobile-manifest.js";
import { mobileGradleValidators } from "./mobile-gradle.js";
import { mobileIosValidators } from "./mobile-ios.js";

export const mobileConfigValidators: readonly StaticValidator[] = [
  ...mobileManifestValidators,
  ...mobileGradleValidators,
  ...mobileIosValidators
];
