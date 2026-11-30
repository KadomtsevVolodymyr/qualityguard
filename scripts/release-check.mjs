import { readFile, readdir } from "node:fs/promises";
import { join, resolve } from "node:path";

const root = resolve(new URL("..", import.meta.url).pathname);
const problems = [];
const read = (p) => readFile(join(root, p), "utf8");
const version = (await read("VERSION")).trim();
for (const p of ["package.json", "packages/core/package.json", "apps/cli/package.json"]) {
  const v = JSON.parse(await read(p)).version;
  if (v !== version) problems.push(`${p} version ${v} differs from VERSION ${version}`);
}
const changelog = await read("CHANGELOG.md");
if (!changelog.includes(`## ${version}`)) problems.push(`CHANGELOG.md has no entry for ${version}`);
for (const f of ["README.md", "LICENSE", "SECURITY.md", "CONTRIBUTING.md", "AGENTS.md", "CLAUDE.md", "ROADMAP.md"]) {
  if (!(await read(f).catch(() => ""))) problems.push(`missing or empty ${f}`);
}
const skillDirs = (await readdir(join(root, "skills"), { withFileTypes: true })).filter((e) => e.isDirectory());
for (const d of skillDirs) {
  const refs = await readdir(join(root, "skills", d.name, "references")).catch(() => []);
  if (!refs.includes("audit-protocol.md") || !refs.includes("finding-format.md")) problems.push(`skill ${d.name} is missing generated references (run skills build)`);
}
const ts = (await import("typescript")).default;

function commentsOf(file, text) {
  const kind = file.endsWith(".mjs") ? ts.ScriptKind.JS : ts.ScriptKind.TS;
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, kind);
  const seen = new Set();
  const out = [];
  const take = (ranges) => {
    for (const r of ranges ?? []) {
      if (seen.has(r.pos)) continue;
      seen.add(r.pos);
      out.push(text.slice(r.pos, r.end));
    }
  };
  const visit = (node) => {
    take(ts.getLeadingCommentRanges(text, node.getFullStart()));
    take(ts.getTrailingCommentRanges(text, node.getEnd()));
    ts.forEachChild(node, visit);
  };
  visit(source);
  take(ts.getLeadingCommentRanges(text, source.endOfFileToken.getFullStart()));
  return out;
}

async function walk(dir, hits) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (["node_modules", "dist", ".git", "fixtures", ".qualityguard"].includes(e.name)) continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) await walk(p, hits);
    else if (/\.(ts|mjs)$/.test(e.name)) {
      const text = await readFile(p, "utf8");
      for (const c of commentsOf(p, text)) {
        if (c.startsWith("///") || c.startsWith("/**") || c.startsWith("#!")) continue;
        hits.push(`${p.slice(root.length + 1)} (ordinary comment: ${c.slice(0, 40).replace(/\n/g, " ")})`);
      }
    }
  }
}
const hits = [];
await walk(join(root, "packages"), hits);
await walk(join(root, "apps"), hits);
await walk(join(root, "scripts"), hits);
for (const h of hits) problems.push(`placeholder or comment in ${h}`);
if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`release check passed for ${version}`);
