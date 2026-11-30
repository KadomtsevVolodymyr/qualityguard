import type { StaticValidator } from "./types.js";
import { flutterKeyboardDismissal, flutterKeyboardType } from "./flutter-input.js";
import { mobileValidators } from "./mobile-index.js";
import { serverValidators } from "./server-index.js";
import { astValidators } from "./ast-index.js";

export * from "./types.js";

export const builtinValidators: readonly StaticValidator[] = [flutterKeyboardDismissal, flutterKeyboardType, ...mobileValidators, ...serverValidators, ...astValidators];
