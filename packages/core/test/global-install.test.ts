import { test } from "node:test";
import assert from "node:assert/strict";
import { lstat, mkdir, mkdtemp, readFile, readdir, readlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { installGlobal, uninstallGlobal, globalStatus } from "../src/index.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");

async function tree(dir: string): Promise<string[]> {
  const out: string[] = [];
  const walk = async (d: string) => {
    for (const e of await readdir(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if ((await lstat(p)).isSymbolicLink()) out.push(`${p.slice(dir.length)}@`);
      else if (e.isDirectory()) await walk(p);
      else out.push(p.slice(dir.length));
    }
  };
  await walk(dir);
  return out.sort();
}

test("global install links one orchestration skill per agent directory, keeps unrelated files and removes cleanly", async () => {
  const home = await mkdtemp(join(tmpdir(), "qg-global-"));
  await mkdir(join(home, ".claude", "skills", "mine"), { recursive: true });
  await writeFile(join(home, ".claude", "skills", "mine", "SKILL.md"), "mine\n");
  await mkdir(join(home, ".local", "bin"), { recursive: true });
  await writeFile(join(home, ".local", "bin", "other"), "#!/bin/sh\n");
  const before = await tree(home);
  const env = { PATH: `${join(home, ".local", "bin")}:/usr/bin` };

  const first = await installGlobal({ frameworkRoot: root, home, env });
  assert.deepEqual(first.problems, []);
  for (const dir of [".claude", ".agents"]) {
    const link = join(home, dir, "skills", "quality-audit");
    assert.equal(resolve(dirname(link), await readlink(link)), join(root, "skills", "quality-audit"));
  }
  assert.equal((await readdir(join(home, ".claude", "skills"))).filter((n) => n === "quality-audit").length, 1);
  assert.equal(await readFile(join(home, ".claude", "skills", "mine", "SKILL.md"), "utf8"), "mine\n");
  assert.ok(((await lstat(join(home, ".local", "bin", "qualityguard"))).mode & 0o111) !== 0);
  assert.equal((await globalStatus({ frameworkRoot: root, home, env })).problems.length, 0);

  const again = await installGlobal({ frameworkRoot: root, home, env });
  assert.deepEqual(again.problems, []);
  assert.equal((await readdir(join(home, ".agents", "skills"))).length, 1);

  await uninstallGlobal({ frameworkRoot: root, home, env });
  assert.deepEqual(await tree(home), before);
});

test("global install never replaces a foreign skill or command and status reports a broken link", async () => {
  const home = await mkdtemp(join(tmpdir(), "qg-global-foreign-"));
  await mkdir(join(home, ".agents", "skills", "quality-audit"), { recursive: true });
  await writeFile(join(home, ".agents", "skills", "quality-audit", "SKILL.md"), "foreign\n");
  await mkdir(join(home, ".local", "bin"), { recursive: true });
  await writeFile(join(home, ".local", "bin", "qualityguard"), "#!/bin/sh\necho foreign\n");
  const env = { PATH: join(home, ".local", "bin") };
  const result = await installGlobal({ frameworkRoot: root, home, env });
  assert.equal(result.problems.filter((p) => p.startsWith("skipped")).length, 2);
  assert.equal(await readFile(join(home, ".agents", "skills", "quality-audit", "SKILL.md"), "utf8"), "foreign\n");
  assert.equal(await readFile(join(home, ".local", "bin", "qualityguard"), "utf8"), "#!/bin/sh\necho foreign\n");

  const clean = await mkdtemp(join(tmpdir(), "qg-global-broken-"));
  await installGlobal({ frameworkRoot: root, home: clean, env: { PATH: join(clean, ".local", "bin") } });
  await uninstallGlobal({ frameworkRoot: root, home: clean });
  assert.equal((await globalStatus({ frameworkRoot: root, home: clean })).installed, false);
});
