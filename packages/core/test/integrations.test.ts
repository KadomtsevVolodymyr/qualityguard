import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile, readdir, lstat, stat, rm, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { agents, installIntegration, uninstallIntegration, integrationStatus, splitFrontmatter } from "../src/index.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");

async function tree(dir: string): Promise<string[]> {
  const out: string[] = [];
  const walk = async (d: string) => {
    for (const e of await readdir(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      const st = await lstat(p);
      if (st.isSymbolicLink()) out.push(p.slice(dir.length) + "@");
      else if (e.isDirectory()) await walk(p);
      else out.push(p.slice(dir.length));
    }
  };
  await walk(dir);
  return out.sort();
}

for (const agent of agents) {
  test(`integration ${agent}: install, discover, idempotent update, uninstall restores the repository`, async () => {
    const repo = await mkdtemp(join(tmpdir(), `qg-int-${agent}-`));
    await writeFile(join(repo, "AGENTS.md"), "# Project rules\nBe nice.\n");
    await writeFile(join(repo, "CLAUDE.md"), "# Claude notes\n");
    const before = await tree(repo);
    const beforeAgents = await readFile(join(repo, "AGENTS.md"), "utf8");
    const beforeClaude = await readFile(join(repo, "CLAUDE.md"), "utf8");

    const first = await installIntegration({ frameworkRoot: root, target: repo, agent });
    assert.ok(first.actions.some((a) => /installed \d+ skills/.test(a)));
    const status = await integrationStatus(root, repo);
    assert.equal(status[0]?.agent, agent);
    assert.equal(status[0]?.current, true);

    const manifest = JSON.parse(await readFile(first.manifestPath, "utf8"));
    const skillsDir = join(repo, manifest.skillsDir);
    const names = await readdir(skillsDir);
    assert.ok(names.length >= 23);
    for (const name of ["quality-audit", "security-core", "store-apple"]) {
      const text = await readFile(join(skillsDir, name, "SKILL.md"), "utf8");
      assert.equal(splitFrontmatter(text)?.data["name"], name);
      assert.ok((await stat(join(skillsDir, name, "references/audit-protocol.md"))).isFile());
    }
    if (agent !== "generic") {
      const instrPath = join(repo, manifest.instruction.path);
      const instr = await readFile(instrPath, "utf8");
      assert.ok(instr.includes(".qualityguard/qg run"));
      assert.equal(instr.includes("{{SKILLS_DIR}}"), false);
      assert.ok(instr.includes(manifest.skillsDir));
    }

    const afterFirst = await tree(repo);
    const second = await installIntegration({ frameworkRoot: root, target: repo, agent });
    assert.ok(second.actions.some((a) => /updated \d+ skills/.test(a)));
    assert.deepEqual(await tree(repo), afterFirst);
    if (agent === "claude-code" || agent === "codex") {
      const text = await readFile(join(repo, manifest.instruction.path), "utf8");
      assert.equal((text.match(/qualityguard:begin/g) ?? []).length, 1);
    }

    await uninstallIntegration({ frameworkRoot: root, target: repo, agent });
    assert.deepEqual(await tree(repo), before);
    assert.equal(await readFile(join(repo, "AGENTS.md"), "utf8"), beforeAgents);
    assert.equal(await readFile(join(repo, "CLAUDE.md"), "utf8"), beforeClaude);
    await rm(repo, { recursive: true });
  });
}

test("integration never overwrites a user's own skill or instruction file; copy mode is self-contained and removable", async () => {
  const repo = await mkdtemp(join(tmpdir(), "qg-int-own-"));
  await mkdir(join(repo, ".cursor/rules"), { recursive: true });
  await writeFile(join(repo, ".cursor/rules/qualityguard.mdc"), "mine\n");
  await mkdir(join(repo, ".cursor/skills/security-core"), { recursive: true });
  await writeFile(join(repo, ".cursor/skills/security-core/SKILL.md"), "mine\n");
  const r = await installIntegration({ frameworkRoot: root, target: repo, agent: "cursor", copy: true });
  assert.ok(r.actions.some((a) => a.includes("skipped security-core")));
  assert.ok(r.actions.some((a) => a.includes("skipped .cursor/rules/qualityguard.mdc")));
  assert.equal(await readFile(join(repo, ".cursor/rules/qualityguard.mdc"), "utf8"), "mine\n");
  assert.equal(await readFile(join(repo, ".cursor/skills/security-core/SKILL.md"), "utf8"), "mine\n");
  assert.ok((await stat(join(repo, ".cursor/skills/store-apple/SKILL.md"))).isFile());
  await uninstallIntegration({ frameworkRoot: root, target: repo, agent: "cursor" });
  assert.equal(await readFile(join(repo, ".cursor/skills/security-core/SKILL.md"), "utf8"), "mine\n");
  assert.equal((await readdir(join(repo, ".cursor/skills"))).length, 1);
  const dry = await installIntegration({ frameworkRoot: root, target: repo, agent: "codex", dryRun: true });
  assert.ok(dry.actions.length > 0);
  assert.equal((await readdir(repo)).includes("AGENTS.md"), false);
});

test("shim is created once, refreshed on update, never overwrites a foreign file and is removed with the last integration", async () => {
  const repo = await mkdtemp(join(tmpdir(), "qg-shim-"));
  await installIntegration({ frameworkRoot: root, target: repo, agent: "claude-code" });
  await installIntegration({ frameworkRoot: root, target: repo, agent: "codex" });
  const shim = join(repo, ".qualityguard", "qg");
  assert.match(await readFile(shim, "utf8"), /apps\/cli\/dist\/src\/main\.js/);
  assert.ok(((await stat(shim)).mode & 0o111) !== 0);
  const again = await installIntegration({ frameworkRoot: root, target: repo, agent: "claude-code" });
  assert.ok(!again.actions.some((a) => a.includes("qg")));
  const skills = (await readdir(join(repo, ".claude", "skills"))).filter((n) => n === "quality-audit");
  assert.equal(skills.length, 1);
  await uninstallIntegration({ frameworkRoot: root, target: repo, agent: "claude-code" });
  await lstat(shim);
  await uninstallIntegration({ frameworkRoot: root, target: repo, agent: "codex" });
  await assert.rejects(lstat(shim));

  const foreign = await mkdtemp(join(tmpdir(), "qg-shim-foreign-"));
  await mkdir(join(foreign, ".qualityguard"), { recursive: true });
  await writeFile(join(foreign, ".qualityguard", "qg"), "#!/bin/sh\necho mine\n");
  const result = await installIntegration({ frameworkRoot: root, target: foreign, agent: "generic" });
  assert.ok(result.actions.some((a) => a.includes("skipped") && a.includes("qg")));
  assert.equal(await readFile(join(foreign, ".qualityguard", "qg"), "utf8"), "#!/bin/sh\necho mine\n");
});
