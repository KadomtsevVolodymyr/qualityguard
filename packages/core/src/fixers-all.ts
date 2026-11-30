import { baseFixers, type Fixer } from "./remediation.js";
import { moreFixers } from "./fixers/index.js";

export const builtinFixers: readonly Fixer[] = [...baseFixers, ...moreFixers];
