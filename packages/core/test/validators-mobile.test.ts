import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { discoverProject } from "../src/index.js";
import { mobileValidators, mobileConfigValidators, mobileCodeValidators } from "../src/validators/mobile-index.js";
import type { ValidatorContext } from "../src/validators/types.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
const fixtures = resolve(root, "fixtures/validators/mobile");

async function runMobile(dir: string): Promise<string[]> {
  const manifest = await discoverProject(dir);
  const context: ValidatorContext = { manifest, readFile: (path) => readFile(join(dir, path), "utf8") };
  const hits: string[] = [];
  for (const validator of mobileValidators) {
    if (!validator.supports(manifest)) continue;
    for (const hit of await validator.run(context)) {
      hits.push(`${validator.ruleId} ${hit.location.file}:${hit.location.line ?? 0}`);
    }
  }
  return hits.sort();
}

test("mobile validators each map to a distinct rule id", () => {
  const ids = mobileValidators.map((v) => v.ruleId);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(mobileConfigValidators.length + mobileCodeValidators.length, mobileValidators.length);
});

test("positive fixture triggers exactly the expected hits", async () => {
  const expected = [
    "MOB-REL-001 android/app/src/main/AndroidManifest.xml:2",
    "MOB-REL-002 android/app/src/main/AndroidManifest.xml:2",
    "MOB-REL-002 ios/Runner/Info.plist:4",
    "MOB-REL-003 android/app/src/main/AndroidManifest.xml:2",
    "MOB-REL-004 android/app/src/main/AndroidManifest.xml:6",
    "MOB-REL-004 android/app/src/main/AndroidManifest.xml:11",
    "MOB-REL-005 android/app/build.gradle:12",
    "MOB-REL-007 android/app/build.gradle:11",
    "MOB-REL-009 android/app/build.gradle:5",
    "MOB-REL-010 ios/Runner/Info.plist:1",
    "MOB-PLT-005 ios/Runner/Info.plist:6",
    "MOB-PLT-005 ios/Runner/Info.plist:10",
    "MEM-LCY-001 lib/home.dart:11",
    "MEM-LCY-002 lib/home.dart:19",
    "MEM-LCY-003 lib/home.dart:20",
    "MEM-LCY-005 lib/home.dart:25",
    "PRV-LOG-001 lib/home.dart:33",
    "PRV-LOG-001 lib/home.dart:34",
    "SEC-TLS-001 lib/home.dart:35",
    "SUP-DEP-003 pubspec.yaml:7",
    "SUP-DEP-003 pubspec.yaml:12",
    "STO-LOC-001 src/auth.ts:4"
  ].sort();
  assert.deepEqual(await runMobile(join(fixtures, "positive")), expected);
});

test("negative fixture with correct equivalents and near-misses produces no hits", async () => {
  assert.deepEqual(await runMobile(join(fixtures, "negative")), []);
});
