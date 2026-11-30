import { runProcess } from "./exec.js";

export interface RuntimeToolInfo {
  name: string;
  available: boolean;
  version?: string;
}

interface Probe {
  name: string;
  command: string;
  args: string[];
}

const probes: Probe[] = [
  { name: "playwright", command: "npx", args: ["--no-install", "playwright", "--version"] },
  { name: "node", command: "node", args: ["--version"] },
  { name: "flutter", command: "flutter", args: ["--version"] },
  { name: "adb", command: "adb", args: ["version"] },
  { name: "xcrun-simctl", command: "xcrun", args: ["--find", "simctl"] },
  { name: "maestro", command: "maestro", args: ["--version"] },
  { name: "appium", command: "appium", args: ["--version"] },
  { name: "lighthouse", command: "lighthouse", args: ["--version"] },
  { name: "axe", command: "axe", args: ["--version"] }
];

function firstLine(text: string): string {
  return (text.split(/\r?\n/).find((l) => l.trim().length > 0) ?? "").trim().slice(0, 160);
}

export async function detectRuntimeTools(options: { cwd?: string; timeoutMs?: number } = {}): Promise<RuntimeToolInfo[]> {
  const timeoutMs = options.timeoutMs ?? 15_000;
  return Promise.all(
    probes.map(async (p): Promise<RuntimeToolInfo> => {
      const r = await runProcess(p.command, p.args, { ...(options.cwd ? { cwd: options.cwd } : {}), timeoutMs, maxBytes: 8 * 1024 });
      if (r.missing || r.timedOut || r.code !== 0) return { name: p.name, available: false };
      const line = firstLine(r.stdout) || firstLine(r.stderr);
      return line ? { name: p.name, available: true, version: line } : { name: p.name, available: true };
    })
  );
}

export function toolAvailable(tools: readonly RuntimeToolInfo[], name: string): boolean {
  return tools.some((t) => t.name === name && t.available);
}
