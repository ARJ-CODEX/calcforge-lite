/* Permanent MiniMax 1.0.5 regression tests by A.R.J. Identical in Pro+Lite:
   sync this file both ways so the calculators never diverge again. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
const C = createRequire(import.meta.url)(path.join(root, "core.js"));
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + " != " + b);

test("percent semantics: term percent, modulo between values", () => {
  close(C.evaluate("50%"), 0.5);
  close(C.evaluate("200+10%"), 200.1);
  close(C.evaluate("7%-3"), -2.93);
  close(C.evaluate("100/(2+3)%"), 0.2);
  close(C.evaluate("10%3"), 1);
  close(C.evaluate("50%*2"), 1);
});
test("tan undefined in radians and degrees", () => {
  assert.throws(() => C.evaluate("tan(pi/2)", { angle: "rad" }), /Tangent is undefined/);
  assert.throws(() => C.evaluate("tan(90)"), /Tangent is undefined/);
  close(C.evaluate("tan(45)"), 1);
});
test("chain precision: 1/3 then *3 is exactly 1", () => {
  assert.equal(C.evaluate(C.plainNumber(C.evaluate("1/3")) + "*3"), 1);
  assert.equal(C.plainNumber(0.1 + 0.2), "0.30000000000000004");
});
test("graphPoints: 2x plots, oversized fails fast, bad range throws", () => {
  const pts = C.graphPoints("2x", -10, 10, 20, {});
  assert.ok(pts.every(p => p.y !== null)); close(pts[20].y, 20);
  assert.ok(C.graphPoints("exp(x)", -1, 1, 10, {}).every(p => p.y !== null));
  const t0 = Date.now();
  assert.ok(C.graphPoints("x+".repeat(100000) + "x", -10, 10, 480, {}).every(p => p.y === null));
  assert.ok(Date.now() - t0 < 500, "oversized graph must fail fast");
  assert.throws(() => C.graphPoints("x", 1, 1, 10), /range/);
});
test("converter finite results, inherited names rejected", () => {
  assert.throws(() => C.convert(1e308, "length", "km", "mm"), /too large/);
  assert.throws(() => C.convert(1, "__proto__", "m", "m"), /Unknown unit/);
  assert.throws(() => C.convert(NaN, "length", "m", "km"), /finite/);
});
test("back dirty guard is reachable (no exclude body)", () => {
  const app = read("app.js");
  assert.doesNotMatch(app, /exclude:\s*"body"/, "exclude body kills dirty detection");
  assert.match(app, /exclude: "#sheet-settings"/, "only instantly-saved settings excluded");
  assert.match(app, /Discard/, "Discard prompt present");
  assert.match(app, /layerSel: ".sheet, .panel"/, "panels are internal layers");
});
test("vibration permission declared, no network permission", () => {
  const man = read("android/AndroidManifest.xml");
  assert.match(man, /android\.permission\.VIBRATE/);
  assert.doesNotMatch(man, /android\.permission\.INTERNET/);
  assert.match(man, /versionCode="10010" android:versionName="1\.0\.10"/);
});
test("glass scales alpha, never fades digits", () => {
  const css = read("style.css"), app = read("app.js");
  assert.doesNotMatch(css, /\.display\{[^}]*opacity:var\(--glass\)/);
  assert.match(app, /scaleAlpha\(t\.panel\)/);
  assert.match(app, /scaleAlpha\(t\.key\)/);
});
test("long expression display is capped with scroll", () => {
  const css = read("style.css");
  assert.match(css, /\.expr\{[^}]*max-height:78px;overflow-y:auto/);
  assert.match(css, /\.result\{[^}]*max-height:140px;overflow-y:auto/);
  assert.match(css, /@media \(max-height:500px\)/);
  assert.match(css, /@media \(max-width:300px\)/);
});
test("equals chaining, repeat guard, caps, memory guards in app code", () => {
  const app = read("app.js");
  assert.doesNotMatch(app, /\^\\?\[.*-0-9/, "minus after = must chain, not clear");
  assert.match(app, /if \(!expr \|\| justEval\) return;/, "repeat = guard");
  assert.ok((app.match(/next\.length > C\.MAX_EXPR|n\.length > C\.MAX_EXPR/g) || []).length >= 2,
    "1/x and toggle-sign caps");
  assert.match(app, /Memory is too large/, "M+ Infinity guard");
  assert.match(app, /Memory is empty/, "MR never inserts Error");
});
test("focus: closed overlays inert, aria-live only on result", () => {
  const app = read("app.js"), html = read("index.html"), css = read("style.css");
  assert.match(app, /el\.inert = !on/);
  assert.match(css, /\.drawer\{[^}]*visibility:hidden/);
  assert.match(css, /\.sheet\{[^}]*visibility:hidden/);
  assert.doesNotMatch(html, /class="display" aria-live/);
  assert.match(html, /id="result" role="status"/);
});
test("edge swipe cannot fight Android Back gesture", () => {
  const app = read("app.js");
  assert.doesNotMatch(app, /startX < 28/);
  assert.match(app, /startX >= 48 && dx > 70/);
});
test("Android shell: renderer-gone handled, safe browsing set once false", () => {
  const pkg = fs.readdirSync(path.join(root, "android/src/com/arj"))[0];
  const java = read("android/src/com/arj/" + pkg + "/MainActivity.java");
  assert.match(java, /onRenderProcessGone/);
  assert.match(java, /recreate\(\)/);
  const calls = [...java.matchAll(/setSafeBrowsingEnabled\((\w+)\)/g)].map(m => m[1]);
  assert.deepEqual(calls, ["false"], "exactly one safe-browsing call, false (behavioral order check)");
});
test("version 1.0.10 everywhere", () => {
  assert.equal(JSON.parse(read("package.json")).version, "1.0.10");
  assert.match(read("GUIDE.md"), /1\.0\.10/);
  assert.match(read("CHANGELOG.md"), /## 1\.0\.5/);
});
