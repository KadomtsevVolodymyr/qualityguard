import type { Fixer } from "../remediation.js";
import { keyboardDismissFixer } from "./keyboard-dismiss.js";
import { controllerDisposeFixer, subscriptionCancelFixer, timerCancelFixer } from "./lifecycle.js";
import { mountedGuardFixer } from "./mounted-guard.js";

export { keyboardDismissFixer, controllerDisposeFixer, subscriptionCancelFixer, timerCancelFixer, mountedGuardFixer };

export const moreFixers: readonly Fixer[] = [controllerDisposeFixer, subscriptionCancelFixer, timerCancelFixer, mountedGuardFixer, keyboardDismissFixer];
