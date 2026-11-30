import type { StaticValidator, ValidatorContext, ValidatorHit } from "./types.js";

const dartFiles = (context: ValidatorContext) => context.manifest.sourceFiles.filter((f) => f.endsWith(".dart"));
const textFieldPattern = /\b(TextField|TextFormField|CupertinoTextField)\s*\(/g;

function lineOf(text: string, index: number): number {
  return text.slice(0, index).split("\n").length;
}

function argumentsAfter(text: string, openParen: number): string {
  let depth = 0;
  for (let i = openParen; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === "(") depth += 1;
    else if (ch === ")") {
      depth -= 1;
      if (depth === 0) return text.slice(openParen, i + 1);
    }
  }
  return text.slice(openParen);
}

const dismissalPattern = /(unfocus\s*\(|keyboardDismissBehavior|FocusScope\.of|hideKeyboard|SystemChannels\.textInput\.invokeMethod\(\s*['"]TextInput\.hide)/;

async function dismissalWrappers(context: ValidatorContext): Promise<Set<string>> {
  const names = new Set<string>();
  for (const file of dartFiles(context)) {
    const text = await context.readFile(file);
    for (const m of text.matchAll(/class\s+(\w+)\s+extends\s+(?:StatelessWidget|StatefulWidget)\b/g)) {
      const start = m.index ?? 0;
      const next = text.indexOf("\nclass ", start + 1);
      const body = text.slice(start, next < 0 ? text.length : next);
      if (dismissalPattern.test(body)) names.add(m[1] as string);
    }
  }
  return names;
}

export const flutterKeyboardDismissal: StaticValidator = {
  ruleId: "UX-INP-001",
  adapter: "flutter",
  supports: (manifest) => manifest.detections.some((d) => d.technology === "flutter"),
  async run(context) {
    const hits: ValidatorHit[] = [];
    const wrappers = await dismissalWrappers(context);
    for (const file of dartFiles(context)) {
      const text = await context.readFile(file);
      const match = new RegExp(textFieldPattern.source).exec(text);
      if (!match || dismissalPattern.test(text)) continue;
      if ([...wrappers].some((name) => new RegExp(`\\b${name}\\s*\\(`).test(text))) continue;
      hits.push({
        location: { file, line: lineOf(text, match.index) },
        observed: "File builds an editable text field but contains no keyboard dismissal mechanism (unfocus, keyboardDismissBehavior or FocusScope).",
        evidence: `${match[1]} declared at ${file}:${lineOf(text, match.index)}`,
        confidence: "medium"
      });
    }
    return hits;
  }
};

const typedLabels: Array<{ label: RegExp; keyboard: string; hint: string }> = [
  { label: /\b(e-?mail)\b/i, keyboard: "emailAddress", hint: "email" },
  { label: /\b(phone|mobile number|tel)\b/i, keyboard: "phone", hint: "phone" }
];

export const flutterKeyboardType: StaticValidator = {
  ruleId: "UX-INP-003",
  adapter: "flutter",
  supports: (manifest) => manifest.detections.some((d) => d.technology === "flutter"),
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const file of dartFiles(context)) {
      const text = await context.readFile(file);
      for (const match of text.matchAll(textFieldPattern)) {
        const args = argumentsAfter(text, (match.index ?? 0) + match[0].length - 1);
        if (/keyboardType\s*:/.test(args)) continue;
        const labelMatch = /(labelText|hintText)\s*:\s*['"]([^'"]*)['"]/.exec(args);
        const label = labelMatch?.[2];
        if (!label) continue;
        const typed = typedLabels.find((t) => t.label.test(label));
        if (!typed) continue;
        const line = lineOf(text, match.index ?? 0);
        hits.push({
          location: { file, line },
          observed: `Field labeled "${label}" does not declare keyboardType (expected ${typed.keyboard}).`,
          evidence: `${match[1]} with ${labelMatch?.[1]}: "${label}" at ${file}:${line}`,
          confidence: "medium"
        });
      }
    }
    return hits;
  }
};
