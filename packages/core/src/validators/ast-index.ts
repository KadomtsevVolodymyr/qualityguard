import type { StaticValidator } from "./types.js";
import { astBackendValidators } from "./ast-backend.js";
import { astWebValidators } from "./ast-web.js";

export const astValidators: readonly StaticValidator[] = [...astBackendValidators, ...astWebValidators];
