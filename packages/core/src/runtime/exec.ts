import { spawn } from "node:child_process";
import { redact } from "../finding.js";

export interface ExecOptions {
  cwd?: string;
  timeoutMs?: number;
  maxBytes?: number;
  env?: NodeJS.ProcessEnv;
}

export interface ExecResult {
  code: number | null;
  stdout: string;
  stderr: string;
  timedOut: boolean;
  missing: boolean;
  truncated: boolean;
  durationMs: number;
}

export function runProcess(command: string, args: readonly string[], options: ExecOptions = {}): Promise<ExecResult> {
  const timeoutMs = options.timeoutMs ?? 30_000;
  const maxBytes = options.maxBytes ?? 64 * 1024;
  const started = Date.now();
  return new Promise((resolvePromise) => {
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    let missing = false;
    let truncated = false;
    let settled = false;
    const append = (current: string, chunk: Buffer): string => {
      if (current.length >= maxBytes) {
        truncated = true;
        return current;
      }
      const next = current + chunk.toString("utf8");
      if (next.length > maxBytes) {
        truncated = true;
        return next.slice(0, maxBytes);
      }
      return next;
    };
    const finish = (code: number | null): void => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolvePromise({
        code,
        stdout: redact(stdout),
        stderr: redact(stderr),
        timedOut,
        missing,
        truncated,
        durationMs: Date.now() - started
      });
    };
    const child = spawn(command, [...args], {
      cwd: options.cwd ?? process.cwd(),
      env: options.env ?? process.env,
      stdio: ["ignore", "pipe", "pipe"],
      shell: false
    });
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, timeoutMs);
    child.stdout.on("data", (c: Buffer) => {
      stdout = append(stdout, c);
    });
    child.stderr.on("data", (c: Buffer) => {
      stderr = append(stderr, c);
    });
    child.on("error", (err: NodeJS.ErrnoException) => {
      if (err.code === "ENOENT") missing = true;
      stderr += String(err.message);
      finish(null);
    });
    child.on("close", (code) => finish(code));
  });
}

export function tail(text: string, maxChars = 800): string {
  const t = text.trim();
  return t.length <= maxChars ? t : `...${t.slice(t.length - maxChars)}`;
}
