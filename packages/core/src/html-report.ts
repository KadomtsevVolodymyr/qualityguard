import type { ReportModel } from "./report-model.js";
import { reportCss, reportJs } from "./html-assets.js";

export function safeJson(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}

export function renderHtmlReport(model: ReportModel): string {
  const csp = "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'";
  return `<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<title>QualityGuard audit report</title>
<style>${reportCss}</style>
</head>
<body>
<header class="top"><h1>QualityGuard audit</h1><nav aria-label="Report sections"><a href="#summary">Summary</a><a href="#findings">Findings</a><a href="#plan">Resolution plan</a><a href="#manual">Manual tasks</a><a href="#categories">Categories</a><a href="#apple">Apple</a><a href="#google">Google Play</a><a href="#tests">Test quality</a><a href="#coverage">Coverage</a></nav><button id="theme" type="button" aria-label="Toggle light and dark theme">Theme</button></header>
<main>
<section id="summary" aria-label="Executive summary"></section>
<section aria-label="Findings"><h2 id="findings">Actionable findings</h2><div class="controls" id="f-controls"></div><div id="f-list"></div></section>
<section><h2>Prioritized resolution plan</h2><div id="plan"></div></section>
<section><h2>Completion criteria and context</h2><div id="done"></div></section>
<section><h2>Manual verification tasks</h2><div id="manual"></div></section>
<section><h2>Category results</h2><div id="categories"></div></section>
<section><h2>Apple App Store compliance</h2><div id="apple"></div></section>
<section><h2>Google Play compliance</h2><div id="google"></div></section>
<section><h2>Test quality</h2><div id="tests"></div></section>
<section><h2>Audit efficiency</h2><div id="efficiency"></div></section>
<section><h2>Resource usage and scan scope</h2><div id="resources"></div></section>
<section><h2>Exceptions</h2><div id="exceptions"></div></section>
<section id="optional-section"><h2>Optional enhancements (shown on request)</h2><div id="optional"></div></section>
<section><h2>Coverage and rule states</h2><details><summary>Show all rule states (passed, accepted, not applicable and unverified are collapsed by default)</summary><div id="coverage"></div></details></section>
</main>
<script id="qg-data" type="application/json">${safeJson(model)}</script>
<script>${reportJs}</script>
</body>
</html>
`;
}
