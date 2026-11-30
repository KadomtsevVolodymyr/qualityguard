export const webScriptSource: string = String.raw`
const path = require("node:path");
const fs = require("node:fs");
const { createRequire } = require("node:module");
const cfg = JSON.parse(process.argv[2]);
const emit = (o) => { process.stdout.write("\nQG_RESULT:" + JSON.stringify(o) + "\n"); };
const req = createRequire(path.join(cfg.projectDir, "qg-noop.js"));
let pw = null;
for (const name of ["playwright", "@playwright/test", "playwright-core"]) {
  try { pw = req(name); break; } catch (e) { pw = null; }
}
if (!pw || !pw.chromium) { emit({ fatal: "playwright-missing" }); process.exit(0); }
let axeSource = null;
try { axeSource = fs.readFileSync(req.resolve("axe-core/axe.min.js"), "utf8"); } catch (e) { axeSource = null; }
const allowed = cfg.allowHosts.map((h) => h.toLowerCase().replace(/^\[|\]$/g, ""));
const hostOk = (u) => { try { const h = new URL(u).hostname.toLowerCase().replace(/^\[|\]$/g, ""); return allowed.includes(h); } catch (e) { return false; } };
const agg = new Map();
const add = (name, state, evidence, partial) => {
  const e = agg.get(name) || { states: [], notes: [], partial: false };
  e.states.push(state); e.notes.push(evidence); if (partial) e.partial = true;
  agg.set(name, e);
};
const step = async (name, fn) => {
  const t0 = Date.now();
  try { const r = await fn(); add(name, r.state, r.evidence, r.partial === true); }
  catch (err) { add(name, "BLOCKED", "step failed: " + String(err && err.message ? err.message : err).split("\n")[0].slice(0, 200), false); }
  return Date.now() - t0;
};
const FOCUSABLE = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[tabindex]:not([tabindex="-1"]),[contenteditable="true"]';
const INDICATOR = /offline|no (internet|network|connection)|connection (lost|problem)|check your (internet|connection)|retry|try again|unavailable|something went wrong/i;

async function newContext(browser, opts) {
  const ctx = await browser.newContext({ viewport: opts.viewport || { width: 1280, height: 800 } });
  ctx.setDefaultTimeout(cfg.timeoutMs);
  await ctx.route("**/*", async (route) => {
    const request = route.request();
    const u = request.url();
    if (u.startsWith("data:") || u.startsWith("about:") || u.startsWith("blob:")) return route.continue();
    if (!hostOk(u)) return route.abort("blockedbyclient");
    if (opts.slowMs && (request.resourceType() === "fetch" || request.resourceType() === "xhr")) {
      await new Promise((r) => setTimeout(r, opts.slowMs));
    }
    return route.continue();
  });
  return ctx;
}

async function main() {
  let browser;
  try { browser = await pw.chromium.launch({ headless: true }); }
  catch (e) { emit({ fatal: "browser-missing", detail: String(e.message).split("\n")[0].slice(0, 200) }); return; }
  try {
    for (const p of cfg.paths) {
      const url = new URL(p, cfg.baseUrl).toString();
      const tag = "[" + p + "] ";

      await step("console-errors", async () => {
        const ctx = await newContext(browser, {});
        try {
          const page = await ctx.newPage();
          const errors = [];
          const insecure = [];
          page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 160)); });
          page.on("pageerror", (e) => errors.push("pageerror: " + String(e.message).slice(0, 160)));
          page.on("request", (r) => { if (r.url().startsWith("http:") && page.url().startsWith("https:")) insecure.push(r.url().slice(0, 120)); });
          await page.goto(url, { waitUntil: "load" });
          await page.waitForTimeout(500);
          const secure = page.url().startsWith("https:");
          add("mixed-content", secure ? (insecure.length ? "FAIL" : "PASS") : "BLOCKED",
            tag + (secure ? (insecure.length ? "insecure subresources: " + insecure.slice(0, 3).join(", ") : "no http subresources on https page") : "page is served over http; mixed content cannot occur or be tested"), false);
          return errors.length ? { state: "FAIL", evidence: tag + errors.length + " console error(s): " + errors.slice(0, 3).join(" | ") } : { state: "PASS", evidence: tag + "no console errors on load" };
        } finally { await ctx.close(); }
      });

      const ctx = await newContext(browser, {});
      let page = null;
      try {
        page = await ctx.newPage();
        await page.goto(url, { waitUntil: "load" });
      } catch (e) {
        const why = "navigation failed: " + String(e.message).split("\n")[0].slice(0, 160);
        for (const n of ["dom-img-alt", "dom-input-labels", "dom-button-names", "axe", "keyboard-focus-visible", "keyboard-no-trap", "keyboard-tab-order"]) add(n, "BLOCKED", tag + why, false);
        await ctx.close();
        page = null;
      }
      if (page) {
        try {
          const dom = await page.evaluate(() => {
            const vis = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none"; };
            const name = (el) => (el.getAttribute("aria-label") || "").trim() || (el.getAttribute("aria-labelledby") ? "x" : "") || (el.getAttribute("title") || "").trim() || (el.textContent || "").trim() || (el.querySelector("img[alt]:not([alt=''])") ? "x" : "");
            const imgs = [...document.querySelectorAll("img")].filter((i) => vis(i) && !i.hasAttribute("alt") && i.getAttribute("role") !== "presentation" && i.getAttribute("aria-hidden") !== "true");
            const inputs = [...document.querySelectorAll("input,select,textarea")].filter((i) => {
              const t = (i.getAttribute("type") || "").toLowerCase();
              if (["hidden", "submit", "button", "reset", "image"].includes(t) || !vis(i)) return false;
              if ((i.getAttribute("aria-label") || "").trim() || i.getAttribute("aria-labelledby") || (i.getAttribute("title") || "").trim()) return false;
              if (i.id && document.querySelector('label[for="' + CSS.escape(i.id) + '"]')) return false;
              return !i.closest("label");
            });
            const buttons = [...document.querySelectorAll('button,[role="button"],a[href]')].filter((b) => vis(b) && !name(b) && !(b.getAttribute("value") || "").trim());
            const d = (l) => l.slice(0, 3).map((e) => e.outerHTML.replace(/\s+/g, " ").slice(0, 80)).join(" | ");
            return { img: [imgs.length, d(imgs)], input: [inputs.length, d(inputs)], button: [buttons.length, d(buttons)] };
          });
          for (const [key, id, what] of [["img", "dom-img-alt", "image(s) without alt"], ["input", "dom-input-labels", "input(s) without label"], ["button", "dom-button-names", "control(s) without accessible name"]]) {
            const [n, sample] = dom[key];
            add(id, n ? "FAIL" : "PASS", tag + (n ? n + " " + what + ": " + sample : "no " + what), false);
          }
        } catch (e) { for (const n of ["dom-img-alt", "dom-input-labels", "dom-button-names"]) add(n, "BLOCKED", tag + "DOM scan failed", false); }

        await step("axe", async () => {
          if (!axeSource) return { state: "BLOCKED", evidence: tag + "axe-core is not resolvable from the project; npm install --save-dev axe-core" };
          await page.addScriptTag({ content: axeSource });
          const res = await page.evaluate(async () => { const r = await window.axe.run(document); return r.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length })); });
          const bad = res.filter((v) => v.impact === "serious" || v.impact === "critical");
          return bad.length ? { state: "FAIL", evidence: tag + bad.slice(0, 5).map((v) => v.id + "(" + v.impact + ",x" + v.n + ")").join(", ") } : { state: "PASS", evidence: tag + "axe-core found no serious or critical violations (" + res.length + " minor)", partial: true };
        });

        const trace = [];
        try {
          const count = await page.evaluate((sel) => [...document.querySelectorAll(sel)].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }).length, FOCUSABLE);
          if (count === 0) {
            for (const n of ["keyboard-focus-visible", "keyboard-no-trap", "keyboard-tab-order"]) add(n, "BLOCKED", tag + "no focusable elements found", false);
          } else {
            await page.evaluate(() => { if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); });
            const steps = Math.min(40, count + 2);
            for (let i = 0; i < steps; i++) {
              await page.keyboard.press("Tab");
              trace.push(await page.evaluate(() => {
                const el = document.activeElement;
                if (!el || el === document.body || el === document.documentElement) return { body: true };
                const cs = getComputedStyle(el);
                const r = el.getBoundingClientRect();
                const visible = (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== "none";
                const key = el.tagName.toLowerCase() + "#" + el.id + "." + String(el.className).slice(0, 30) + ":" + Math.round(r.top) + ":" + Math.round(r.left);
                return { key, visible, y: r.top + window.scrollY, pos: el.tabIndex > 0 };
              }));
            }
            const els = trace.filter((t) => !t.body);
            const noFocus = els.filter((t) => !t.visible);
            add("keyboard-focus-visible", noFocus.length ? "FAIL" : (els.length ? "PASS" : "FAIL"),
              tag + (els.length ? (noFocus.length ? noFocus.length + " of " + els.length + " focused element(s) show no outline or shadow: " + noFocus.slice(0, 2).map((t) => t.key).join(", ") : els.length + " focused element(s) all show an outline or shadow") : "Tab never moved focus into the page"), !noFocus.length && els.length > 0);
            let run = 1, maxRun = 1;
            for (let i = 1; i < els.length; i++) { run = els[i].key === els[i - 1].key ? run + 1 : 1; maxRun = Math.max(maxRun, run); }
            add("keyboard-no-trap", !els.length || maxRun >= 5 ? "FAIL" : "PASS", tag + (!els.length ? "Tab never moved focus" : maxRun >= 5 ? "focus stayed on one element for " + maxRun + " Tab presses" : "focus advanced across " + new Set(els.map((t) => t.key)).size + " distinct element(s)"), false);
            const positive = els.filter((t) => t.pos).length;
            let regress = 0;
            for (let i = 1; i < els.length; i++) { if (els[i].key !== els[0].key && els[i].y < els[i - 1].y - 200) regress++; }
            add("keyboard-tab-order", positive || regress ? "FAIL" : "PASS", tag + (positive ? positive + " element(s) use positive tabindex" : regress ? regress + " jump(s) upward against visual order" : "tab order follows visual order for " + els.length + " stop(s)"), !positive && !regress);
          }
        } catch (e) { for (const n of ["keyboard-focus-visible", "keyboard-no-trap", "keyboard-tab-order"]) add(n, "BLOCKED", tag + "keyboard probe failed", false); }
        await ctx.close();
      }

      await step("responsive-overflow", async () => {
        const notes = []; let bad = false;
        for (const w of cfg.viewports) {
          const c = await newContext(browser, { viewport: { width: w, height: 800 } });
          try {
            const pg = await c.newPage();
            await pg.goto(url, { waitUntil: "load" });
            const o = await pg.evaluate((vw) => ({ sw: document.documentElement.scrollWidth, wide: [...document.querySelectorAll("body *")].filter((e) => e.getBoundingClientRect().right > vw + 1).slice(0, 2).map((e) => e.tagName.toLowerCase() + (e.id ? "#" + e.id : "")) }), w);
            if (o.sw > w + 1) { bad = true; notes.push(w + "px: scrollWidth " + o.sw + " (" + o.wide.join(",") + ")"); } else notes.push(w + "px ok");
          } finally { await c.close(); }
        }
        return { state: bad ? "FAIL" : "PASS", evidence: tag + notes.join("; "), partial: !bad };
      });

      await step("offline-state", async () => {
        const c = await newContext(browser, {});
        try {
          const pg = await c.newPage();
          await pg.goto(url, { waitUntil: "load" });
          await c.setOffline(true);
          await pg.evaluate(() => window.dispatchEvent(new Event("offline")));
          await pg.waitForTimeout(700);
          const text = await pg.evaluate(() => (document.body.innerText || "") + " " + [...document.querySelectorAll('[role="alert"],[role="status"]')].map((e) => e.textContent).join(" "));
          const found = INDICATOR.test(text);
          return { state: found ? "PASS" : "FAIL", evidence: tag + (found ? "offline or retry message appeared after the offline event" : "no offline or retry message appeared after going offline"), partial: found };
        } finally { await c.close(); }
      });

      await step("slow-network", async () => {
        const c = await newContext(browser, { slowMs: cfg.slowMs });
        try {
          const pg = await c.newPage();
          let n = 0;
          pg.on("request", (r) => { if (r.resourceType() === "fetch" || r.resourceType() === "xhr") n++; });
          await pg.goto(url, { waitUntil: "domcontentloaded" });
          await pg.waitForTimeout(900);
          if (n === 0) return { state: "BLOCKED", evidence: tag + "page made no fetch/XHR requests to slow down" };
          const found = await pg.evaluate(() => !!document.querySelector('[aria-busy="true"],[role="progressbar"],[class*="spinner" i],[class*="loading" i],[class*="skeleton" i]') || /loading|please wait/i.test(document.body.innerText || ""));
          return { state: found ? "PASS" : "FAIL", evidence: tag + (found ? "loading indicator visible while requests were delayed" : "no loading indicator while " + n + " request(s) were delayed"), partial: found };
        } finally { await c.close(); }
      });
    }
  } finally { await browser.close(); }
  const results = [];
  for (const [name, e] of agg) {
    const state = e.states.includes("FAIL") ? "FAIL" : (e.states.every((s) => s === "PASS") ? "PASS" : "BLOCKED");
    results.push({ name, state, evidence: e.notes.join(" || ").slice(0, 900), partial: e.partial });
  }
  emit({ results });
}
main().then(() => process.exit(0), (e) => { emit({ fatal: "error", detail: String(e && e.message ? e.message : e).slice(0, 300) }); process.exit(0); });
`;
