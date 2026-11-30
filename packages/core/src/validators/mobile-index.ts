import type { StaticValidator } from "./types.js";
import { mobileConfigValidators } from "./mobile-config.js";
import { mobileCodeValidators } from "./mobile-code.js";

export { mobileConfigValidators } from "./mobile-config.js";
export { mobileCodeValidators } from "./mobile-code.js";

export const mobileValidators: readonly StaticValidator[] = [...mobileConfigValidators, ...mobileCodeValidators];
