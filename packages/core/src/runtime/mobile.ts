import { access } from "node:fs/promises";
import { join, resolve } from "node:path";
import { redact } from "../finding.js";
import { runProcess, tail } from "./exec.js";
import { blocked, type RuntimeResult } from "./types.js";

export interface FlutterTestSpec {
  projectDir: string;
  allowExecute: boolean;
  integration?: boolean;
  deviceId?: string;
  timeoutMs?: number;
  ruleIds?: string[];
}

async function exists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

export async function runFlutterTests(spec: FlutterTestSpec): Promise<RuntimeResult[]> {
  const started = Date.now();
  const integration = spec.integration === true;
  const checkId = integration ? "mobile.flutter-integration-test" : "mobile.flutter-test";
  const ruleIds = spec.ruleIds ?? [];
  if (spec.allowExecute !== true) return [blocked(checkId, ruleIds, "allowExecute is not set; flutter test was not run", started)];
  const dir = resolve(spec.projectDir);
  if (!(await exists(join(dir, "pubspec.yaml")))) return [blocked(checkId, ruleIds, `No pubspec.yaml in ${dir}`, started)];
  const testDir = integration ? "integration_test" : "test";
  if (!(await exists(join(dir, testDir)))) return [blocked(checkId, ruleIds, `No ${testDir}/ directory in ${dir}`, started)];
  const args = integration ? ["test", "integration_test", ...(spec.deviceId ? ["-d", spec.deviceId] : [])] : ["test"];
  const run = await runProcess("flutter", args, { cwd: dir, timeoutMs: spec.timeoutMs ?? 300_000, maxBytes: 64 * 1024 });
  if (run.missing) {
    return [blocked(checkId, ruleIds, "flutter is not installed or not on PATH; install the Flutter SDK to run this check", started)];
  }
  if (run.timedOut) return [{ checkId, ruleIds, state: "FAIL", evidence: `flutter ${args.join(" ")} timed out`, durationMs: run.durationMs }];
  const output = tail(redact(`${run.stdout}\n${run.stderr}`));
  if (integration && run.code !== 0 && /No devices found|no connected devices|Unable to find a device/i.test(output)) {
    return [blocked(checkId, ruleIds, `No device available for integration tests: ${tail(output, 300)}`, started)];
  }
  return [
    {
      checkId,
      ruleIds,
      state: run.code === 0 ? "PASS" : "FAIL",
      evidence: `flutter ${args.join(" ")} exited ${run.code}${run.truncated ? " (output truncated)" : ""}: ${tail(output, 600)}`,
      durationMs: run.durationMs
    }
  ];
}

export interface AdbSpec {
  allowExecute: boolean;
  serial?: string;
  package?: string;
  timeoutMs?: number;
}

const adbCheckIds: Array<[string, string[]]> = [
  ["mobile.adb-devices", []],
  ["mobile.adb-orientation", ["UI-LAY-006"]],
  ["mobile.adb-kill-restore", ["MOB-PLT-006", "LCY-RST-005"]]
];

function pause(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

export async function runAdbChecks(spec: AdbSpec): Promise<RuntimeResult[]> {
  const started = Date.now();
  const all = (why: string): RuntimeResult[] => adbCheckIds.map(([id, rules]) => blocked(id, rules, why, started));
  if (spec.allowExecute !== true) return all("allowExecute is not set; adb checks were not run");
  const timeoutMs = spec.timeoutMs ?? 15_000;
  const list = await runProcess("adb", ["devices", "-l"], { timeoutMs, maxBytes: 16 * 1024 });
  if (list.missing) return all("adb is not installed or not on PATH; install Android platform-tools");
  if (list.code !== 0) return all(`adb devices failed: ${tail(list.stderr, 200)}`);
  const devices = list.stdout
    .split(/\r?\n/)
    .slice(1)
    .map((l) => l.trim().split(/\s+/))
    .filter((p) => p.length >= 2 && p[1] === "device")
    .map((p) => p[0] ?? "");
  if (devices.length === 0) return all("No Android device or emulator in state 'device'; start an emulator or connect a device");
  const serial = spec.serial ?? devices[0] ?? "";
  if (!devices.includes(serial)) return all(`Device ${serial} is not connected (connected: ${devices.join(", ")})`);
  const results: RuntimeResult[] = [
    { checkId: "mobile.adb-devices", ruleIds: [], state: "PASS", evidence: `Connected: ${devices.join(", ")}`, durationMs: Date.now() - started }
  ];
  const pkg = spec.package;
  if (pkg === undefined || !/^[A-Za-z][\w]*(\.[A-Za-z][\w]*)+$/.test(pkg)) {
    results.push(...adbCheckIds.slice(1).map(([id, rules]) => blocked(id, rules, "A valid Android package name is required (spec.package)", started)));
    return results;
  }
  const sh = (args: string[]) => runProcess("adb", ["-s", serial, ...args], { timeoutMs, maxBytes: 32 * 1024 });
  const launch = () => sh(["shell", "monkey", "-p", pkg, "-c", "android.intent.category.LAUNCHER", "1"]);
  const alive = async (): Promise<boolean> => (await sh(["shell", "pidof", pkg])).stdout.trim().length > 0;
  const crashed = async (): Promise<boolean> => (await sh(["logcat", "-d", "-b", "crash", "-t", "40"])).stdout.includes(pkg);

  await sh(["logcat", "-c"]);
  const l1 = await launch();
  await pause(2500);
  if (l1.code !== 0 || !(await alive())) {
    results.push(...adbCheckIds.slice(1).map(([id, rules]) => blocked(id, rules, `Package ${pkg} could not be launched on ${serial}`, started)));
    return results;
  }

  const t1 = Date.now();
  const originalAuto = (await sh(["shell", "settings", "get", "system", "accelerometer_rotation"])).stdout.trim();
  const originalRot = (await sh(["shell", "settings", "get", "system", "user_rotation"])).stdout.trim();
  await sh(["shell", "settings", "put", "system", "accelerometer_rotation", "0"]);
  let orientation: RuntimeResult;
  try {
    await sh(["shell", "settings", "put", "system", "user_rotation", "1"]);
    await pause(1500);
    await sh(["shell", "settings", "put", "system", "user_rotation", "0"]);
    await pause(1500);
    const ok = (await alive()) && !(await crashed());
    orientation = {
      checkId: "mobile.adb-orientation",
      ruleIds: ["UI-LAY-006"],
      state: ok ? "PASS" : "FAIL",
      evidence: ok ? "App survived portrait -> landscape -> portrait with no crash log; layout was not inspected" : "App process died or logged a crash during rotation",
      durationMs: Date.now() - t1,
      ...(ok ? { partial: true } : {})
    };
  } finally {
    if (/^\d$/.test(originalRot)) await sh(["shell", "settings", "put", "system", "user_rotation", originalRot]);
    if (/^\d$/.test(originalAuto)) await sh(["shell", "settings", "put", "system", "accelerometer_rotation", originalAuto]);
  }
  results.push(orientation);

  const t2 = Date.now();
  await sh(["shell", "input", "keyevent", "KEYCODE_HOME"]);
  await pause(1000);
  await sh(["shell", "am", "kill", pkg]);
  await pause(1000);
  const killed = !(await alive());
  await launch();
  await pause(2500);
  const back = await alive();
  const crash = await crashed();
  const ok = back && !crash;
  results.push({
    checkId: "mobile.adb-kill-restore",
    ruleIds: ["MOB-PLT-006", "LCY-RST-005"],
    state: ok ? "PASS" : "FAIL",
    evidence: redact(`Background kill ${killed ? "ended" : "did not end"} the process; relaunch ${back ? "started" : "failed"}${crash ? "; crash log mentions the package" : ""}. Restored UI state was not inspected`),
    durationMs: Date.now() - t2,
    ...(ok ? { partial: true } : {})
  });
  return results;
}

export async function listSimulators(options: { allowExecute: boolean; timeoutMs?: number }): Promise<RuntimeResult> {
  const started = Date.now();
  const checkId = "mobile.simctl-list";
  if (options.allowExecute !== true) return blocked(checkId, [], "allowExecute is not set; simctl was not run", started);
  const run = await runProcess("xcrun", ["simctl", "list", "devices", "available", "--json"], { timeoutMs: options.timeoutMs ?? 20_000, maxBytes: 512 * 1024 });
  if (run.missing || run.code !== 0) return blocked(checkId, [], "xcrun simctl is unavailable; install Xcode command line tools on macOS", started);
  try {
    const parsed = JSON.parse(run.stdout) as { devices?: Record<string, Array<{ name: string; state: string }>> };
    const flat = Object.values(parsed.devices ?? {}).flat();
    const booted = flat.filter((d) => d.state === "Booted").map((d) => d.name);
    return { checkId, ruleIds: [], state: "PASS", evidence: `${flat.length} simulator(s) available; booted: ${booted.join(", ") || "none"}`, durationMs: Date.now() - started };
  } catch {
    return blocked(checkId, [], "Could not parse simctl output", started);
  }
}
