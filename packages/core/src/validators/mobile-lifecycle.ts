import type { StaticValidator, ValidatorContext, ValidatorHit } from "./types.js";
import { blankComments, closingIndex, dartFiles, hasDetection, lineOf } from "./mobile-util.js";

interface StateFile {
  file: string;
  text: string;
}

async function stateFiles(context: ValidatorContext): Promise<StateFile[]> {
  const out: StateFile[] = [];
  for (const file of dartFiles(context.manifest)) {
    const text = blankComments(await context.readFile(file));
    if (/\bextends\s+(?:Consumer)?State\s*</.test(text)) out.push({ file, text });
  }
  return out;
}

function unreleased(
  ruleId: string,
  pattern: RegExp,
  release: "dispose" | "cancel",
  kind: string
): StaticValidator {
  return {
    ruleId,
    adapter: "flutter",
    supports: (manifest) => hasDetection(manifest, "flutter"),
    async run(context) {
      const hits: ValidatorHit[] = [];
      for (const { file, text } of await stateFiles(context)) {
        for (const match of text.matchAll(pattern)) {
          const name = match[1] ?? "";
          if (new RegExp(`\\b${name}\\s*\\??\\.\\s*${release}\\s*\\(`).test(text)) continue;
          const line = lineOf(text, match.index ?? 0);
          hits.push({
            location: { file, line },
            observed: `${kind} "${name}" is created in a State class but never ${release === "dispose" ? "disposed" : "cancelled"}.`,
            evidence: `${name} assigned at ${file}:${line}; no ${name}.${release}() in the file`,
            confidence: "high"
          });
        }
      }
      return hits;
    }
  };
}

export const flutterControllerDisposed = unreleased(
  "MEM-LCY-001",
  /\b(\w+)\s*=\s*(?:TextEditingController|AnimationController|ScrollController|TabController|PageController|FocusNode)(?:\.\w+)?\s*\(/g,
  "dispose",
  "Controller or FocusNode"
);

export const flutterSubscriptionCancelled = unreleased(
  "MEM-LCY-002",
  /\b(\w+)\s*=\s*[^;\n]*?\.listen\s*\(/g,
  "cancel",
  "Stream subscription"
);

export const flutterTimerCancelled = unreleased(
  "MEM-LCY-003",
  /\b(\w+)\s*=\s*Timer(?:\.periodic)?\s*\(/g,
  "cancel",
  "Timer"
);

export const flutterSetStateMounted: StaticValidator = {
  ruleId: "MEM-LCY-005",
  adapter: "flutter",
  supports: (manifest) => hasDetection(manifest, "flutter"),
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const { file, text } of await stateFiles(context)) {
      const reported = new Set<number>();
      for (const asyncOpen of text.matchAll(/\basync\s*\{/g)) {
        const open = (asyncOpen.index ?? 0) + asyncOpen[0].length - 1;
        const close = closingIndex(text, open);
        if (close < 0) continue;
        const body = text.slice(open, close);
        const awaits = [...body.matchAll(/\bawait\b/g)].map((m) => m.index ?? 0);
        for (const call of body.matchAll(/\bsetState\s*\(/g)) {
          const at = call.index ?? 0;
          const lastAwait = awaits.filter((i) => i < at).pop();
          if (lastAwait === undefined) continue;
          if (/\bmounted\b/.test(body.slice(lastAwait, at))) continue;
          const absolute = open + at;
          if (reported.has(absolute)) continue;
          reported.add(absolute);
          const line = lineOf(text, absolute);
          hits.push({
            location: { file, line },
            observed: "setState runs after an await without a mounted check, so it can run on a disposed State.",
            evidence: `setState at ${file}:${line} follows an await with no mounted guard`,
            confidence: "medium"
          });
        }
      }
    }
    return hits;
  }
};

export const mobileLifecycleValidators: readonly StaticValidator[] = [
  flutterControllerDisposed,
  flutterSubscriptionCancelled,
  flutterTimerCancelled,
  flutterSetStateMounted
];
