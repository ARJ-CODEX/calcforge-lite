/* CalcForge Lite sibling-pattern regressions (2026-12-23 follow-up):
   patterns CalcForge Pro's pre-dump round fixed, verified present in
   Lite against real source/Chromium, then fixed minimally.
   Behavioral proof lives in tests/browser-check.mjs (real Chromium:
   full-precision copy, two-tap clear, multi-tab merge/clear-wins,
   storage-full progressive trim, >=44px keys at small windows). */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = f => fs.readFileSync(path.join(root, f), "utf8");
globalThis.window = globalThis;
eval(read("core.js"));
const C = globalThis.CalcCore;

test("copy is full precision; display stays max 3 decimals", () => {
  const app = read("app.js");
  assert.match(app, /const text = C\.plainNumber\(value\)/);
  assert.doesNotMatch(app, /justEval \? resultEl\.textContent/);
  assert.match(app, /if \(!Number\.isFinite\(value\)\) \{ toast\("Nothing to copy yet"\)/);
  assert.equal(C.formatNumber(1 / 3), "0.333");
  assert.equal(C.plainNumber(1 / 3), "0.3333333333333333");
});

test("clear history is two-tap with empty-history honesty", () => {
  const app = read("app.js");
  assert.match(app, /Tap again to clear/);
  assert.match(app, /Date\.now\(\) - clearArmedAt > 4000/);
  assert.match(app, /History is already empty/);
  assert.match(app, /state\.historyClearedAt = Date\.now\(\)/);
  assert.doesNotMatch(app, /btn-clear-history"\)\.addEventListener\("click", \(\) => \{\s+state\.history = \[\]/);
});

test("domain errors are honest, not 'Result is too large'", () => {
  assert.throws(() => C.evaluate("log(0)"), /Logarithm needs a positive number/);
  assert.throws(() => C.evaluate("ln(-1)"), /Logarithm needs a positive number/);
  assert.throws(() => C.evaluate("sqrt(-1)"), /Square root needs a number >= 0/);
  assert.throws(() => C.evaluate("asin(2)"), /Inverse trig needs a value from -1 to 1/);
  assert.throws(() => C.evaluate("acos(-2)"), /Inverse trig needs a value from -1 to 1/);
  assert.equal(C.evaluate("log(100)"), 2);
  assert.equal(C.evaluate("sqrt(9)"), 3);
});

test("Electron navigation locked to bundled page; external = own repo", () => {
  const main = read("main.js");
  assert.match(main, /pathToFileURL\(path\.join\(__dirname,'index\.html'\)\)/);
  assert.match(main, /if\(url!==indexUrl\) e\.preventDefault\(\)/);
  assert.match(main, /github\\\.com\\\/ARJ-CODEX/);
  assert.doesNotMatch(main, /startsWith\('file:\/\/'\)/);
});

test("storage-full trims progressively, commits only what saved", () => {
  const app = read("app.js");
  assert.match(app, /for \(const keep of \[200, 100, 40, 10, 0\]\)/);
  assert.match(app, /Object\.assign\(\{\}, state, \{ history: state\.history\.slice\(0, keep\) \}\)/);
  assert.doesNotMatch(app, /state\.history = state\.history\.slice\(0, 40\)/);
  // storage toast must not be overwritten by the handler's own toast
  assert.doesNotMatch(app, /save\(\); toast\(/);
});

test("platform claims Android+Linux everywhere; guide states copy/clear", () => {
  assert.match(read("index.html"), /CalcForge Lite for Android and Linux/);
  assert.doesNotMatch(read("android/build.py"), /Android only/);
  assert.match(read("android/build.py"), /sha256\(stage \/ name\) == sha256\(src\)/);
  const guide = read("GUIDE.md");
  assert.match(guide, /copy the result at full precision/);
  assert.match(guide, /tap again to confirm/);
  globalThis.window = globalThis;
  eval(read("guide.js"));
  assert.equal(globalThis.GUIDE_TEXT, guide, "guide.js byte-sync with GUIDE.md");
});

test("CI workflow + browser-check does not mutate the repo", () => {
  const ci = read(".github/workflows/ci.yml");
  assert.match(ci, /npm ci --ignore-scripts/);
  assert.match(ci, /npm test/);
  const bc = read("tests/browser-check.mjs");
  assert.match(bc, /CALCFORGE_SCREENSHOT \|\| "\/tmp\/calcforge-lite-screenshot-mobile\.png"/);
  assert.doesNotMatch(bc, /docs\/screenshot-mobile\.png/);
  assert.match(bc, /playwright-core not found/);
  assert.match(bc, /process\.exit\(2\)/);
  const pkg = JSON.parse(read("package.json"));
  assert.equal(pkg.scripts["test:browser"], "node tests/browser-check.mjs");
  assert.ok(pkg.devDependencies.electron && pkg.devDependencies["electron-builder"],
    "fresh checkout devDependencies present (already true in Lite)");
});

test("dangling exponent previews as the number, 2e keeps meaning (Pro sync)", () => {
  assert.equal(C.displayState("1e-").validExpr, "1");
  assert.equal(C.displayState("1e-").value, 1);
  assert.equal(C.displayState("1e+").value, 1);
  assert.equal(C.displayState("5+1e-").value, 6);
  assert.equal(C.displayState("1.5e-").value, 1.5);
  assert.equal(C.evaluate("2e"), 2 * Math.E);
});
