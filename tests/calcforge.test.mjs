import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
await import(path.join(root, "core.js"));
const C = globalThis.CalcCore;
const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

test("basic arithmetic and precedence", () => {
  close(C.evaluate("2+3*4"), 14);
  close(C.evaluate("(2+3)*4"), 20);
  close(C.evaluate("10/4"), 2.5);
  close(C.evaluate("-5+3"), -2);
  close(C.evaluate("2^10"), 1024);
  close(C.evaluate("2^3^2"), 512); // right associative
  close(C.evaluate("2(3+4)"), 14); // implicit multiplication
  close(C.evaluate("3pi"), 3 * Math.PI);
});
test("percent both ways", () => {
  close(C.evaluate("50%"), 0.5);
  close(C.evaluate("200+10%"), 200.1);
  close(C.evaluate("10%3"), 1); // modulo
});
test("scientific functions deg/rad", () => {
  close(C.evaluate("sin(90)"), 1);
  close(C.evaluate("cos(0)"), 1);
  close(C.evaluate("sin(pi/2)", { angle: "rad" }), 1);
  close(C.evaluate("asin(1)"), 90);
  close(C.evaluate("log(1000)"), 3);
  close(C.evaluate("ln(e)"), 1);
  close(C.evaluate("sqrt(144)"), 12);
  close(C.evaluate("5!"), 120);
  close(C.evaluate("abs(-7)"), 7);
});
test("persian and arabic digits normalize to english", () => {
  close(C.evaluate("۱۲+۳"), 15);
  close(C.evaluate("٤×٥"), 20);
  assert.equal(C.normalizeDigits("۱۲٫۵"), "12.5");
});
test("hostile and invalid input rejected, no eval", () => {
  for (const bad of ["", "1/0", "2+", "(1+2", "alert(1)", "constructor", "1;2", "__proto__",
                     "x".repeat(600), "sqrt(-1)", "(-1)!", "1.2.3", "5^^2", "pi pi pi )"]) {
    assert.throws(() => C.evaluate(bad), undefined, bad);
  }
  const src = fs.readFileSync(path.join(root, "core.js"), "utf8");
  assert.ok(!/\beval\s*\(/.test(src) && !/Function\s*\(/.test(src));
});
test("formatting english grouping", () => {
  assert.equal(C.formatNumber(1234567.891), "1,234,567.891");
  assert.equal(C.formatNumber(0), "0");
  assert.equal(C.formatNumber(0.1 + 0.2), "0.3");
  assert.ok(C.formatNumber(1e16).includes("e"));
  assert.equal(C.plainNumber(1234.5), "1234.5");
});
test("unit conversion exact definitions", () => {
  close(C.convert(1, "length", "in", "mm"), 25.4);
  close(C.convert(1, "mass", "lb", "kg"), 0.45359237);
  close(C.convert(100, "temperature", "C", "F"), 212);
  close(C.convert(32, "temperature", "F", "K"), 273.15);
  close(C.convert(1, "data", "GiB", "MiB"), 1024);
  assert.throws(() => C.convert(-300, "temperature", "C", "F"));
  assert.throws(() => C.convert(1, "length", "m", "parsec"));
});
test("programmer bases", () => {
  assert.equal(C.toBase(255, 16), "FF");
  assert.equal(C.toBase(10, 2), "1010");
  assert.equal(C.fromBase("FF", 16), 255);
  assert.throws(() => C.fromBase("2", 2));
  assert.throws(() => C.fromBase("GG", 16));
});
test("graph points handle gaps", () => {
  const pts = C.graphPoints("sin(x)", -10, 10, 100, { angle: "rad" });
  assert.equal(pts.length, 101);
  assert.ok(pts.every(p => p.y === null || Number.isFinite(p.y)));
  const gap = C.graphPoints("1/x", -1, 1, 10, {});
  assert.ok(gap.some(p => p.y === null));
});
test("ten themes, distinct, complete", () => {
  assert.equal(C.THEMES.length, 10);
  assert.equal(new Set(C.THEMES.map(t => t.id)).size, 10);
  for (const t of C.THEMES) for (const k of ["name","bg","panel","key","text","accent","accent2","glow"])
    assert.ok(t[k], t.id + " " + k);
  assert.ok(C.THEMES.some(t => /Gaming/.test(t.name)));
});
test("package completeness: icons, guide, license, manifest", () => {
  for (const f of ["icon-192.png","icon-512.png","icon-maskable-512.png","apple-touch-icon.png",
                   "favicon.ico","icon.svg","GUIDE.md","LICENSE","README.md","manifest.webmanifest",
                   "index.html","style.css","core.js","app.js","config.js","guide.js","locale-en.js"])
    assert.ok(fs.existsSync(path.join(root, f)), f);
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.ok(html.includes('lang="en"'));
  assert.ok(!/style=/.test(html), "inline style violates CSP");
  assert.ok(html.includes("connect-src 'none'"));
  const guide = fs.readFileSync(path.join(root, "GUIDE.md"), "utf8");
  assert.ok(guide.includes("A.R.J") && guide.includes("Themes"));
  const all = ["index.html","app.js","core.js","GUIDE.md","README.md"]
    .map(f => fs.readFileSync(path.join(root, f), "utf8")).join("\n");
  // Persian/Arabic digit glyphs in core.js are normalization input only, never displayed.
  const visible = all.replace(/[\u0600-\u06FF]/g, c => /[\u0660-\u0669\u06F0-\u06F9\u066B\u066C]/.test(c) ? "" : c);
  assert.ok(!/[\u0600-\u06FF]/.test(visible), "non-English text in app");
});
test("stress: 20000 evaluations stay fast and correct", () => {
  const t0 = Date.now();
  let sum = 0;
  for (let i = 0; i < 20000; i++) sum += C.evaluate("sin(30)+2^8/4+15%");
  assert.ok(Number.isFinite(sum));
  assert.ok(Date.now() - t0 < 5000, "too slow: " + (Date.now() - t0));
});

test("heavy-test regressions: prototype names, nesting, adjacency", () => {
  for (const bad of ["constructor(1)*2", "constructor", "2 3", "1.2e3.4", "(2)3",
                     "(".repeat(120) + "1" + ")".repeat(120), "-".repeat(200) + "1"])
    assert.throws(() => C.evaluate(bad), undefined, bad.slice(0, 40));
  close(C.evaluate("1\n+2"), 3);
  close(C.evaluate("sin(180)"), 0);
  assert.throws(() => C.evaluate("tan(90)"), /Tangent is undefined/);
  assert.throws(() => C.convert(1, "__proto__", "x", "y"), /Unknown unit/);
  assert.throws(() => C.convert(1, "length", "constructor", "m"), /Unknown unit/);
  assert.throws(() => C.convert(NaN, "length", "m", "km"), /finite/);
  assert.throws(() => C.convert(1, "temperature", "X", "C"), /Unknown unit/);
  assert.equal(C.fromBase("-FF", 16), -255);
  assert.equal(C.toBase(-255, 16), "-FF");
  assert.throws(() => C.toBase(255, 3), /Unsupported base/);
  assert.throws(() => C.fromBase("9".repeat(200), 10), /too large/);
  assert.equal(C.formatNumber(999999999999999), "1e+15");
  assert.throws(() => C.graphPoints("x", 1, 1, 10), /range/);
});

test("heavy-test regressions: shell, a11y, motion, docs identity", () => {
  const read = f => fs.readFileSync(path.join(root, f), "utf8");
  assert.ok(read("locale-en.js").includes("window.CalcCore"));
  assert.ok(!read("locale-en.js").includes("ChatForge"));
  assert.ok(read("CONTRIBUTING.md").includes("CalcForge Lite"));
  assert.ok(read("CONTRIBUTORS.md").includes("calcforge-lite"));
  const css = read("style.css");
  assert.ok(css.includes("prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important"));
  assert.ok(!css.includes("opacity:var(--glass)"), "glass must not fade text");
  assert.ok(!css.includes("blur(46px)"), "aurora blur filter is a frame-budget trap");
  assert.ok(css.includes("max-height:500px"), "landscape compact layout");
  const app = read("app.js");
  assert.ok(app.includes("__arjCloseOverlays") && app.includes("el.inert"));
  assert.ok(app.includes("aria-pressed"));
  const html = read("index.html");
  assert.equal((html.match(/role="dialog"/g) || []).length, 5);
  const java = read("android/src/com/arj/calcforgelite/MainActivity.java");
  assert.ok(java.includes("__arjBack") && java.includes("fileCb = cb"));
  assert.ok(read("android/build.py").includes(".idsig"));
  assert.equal(read("GUIDE.md").includes("Android Back button closes"), true);
  assert.ok(read("guide.js").includes("Android Back button closes"));
});
test("display model 1.0.11: expression big main, realtime result small below", () => {
  assert.deepEqual(C.displayState("5*5"), { entry: "5", preview: "= 25", top: "= 25", main: "5*5", validExpr: "5*5", value: 25 });
  const d = C.displayState("9*95*965*6*6*");
  assert.equal(d.entry, "6"); assert.equal(d.preview, "= 29,702,700"); assert.equal(d.main, "9*95*965*6*6*"); assert.equal(d.top, "= 29,702,700");
  assert.equal(C.displayState("").entry, "0");
  assert.equal(C.displayState("5+").preview, "= 5"); assert.equal(C.displayState("5+").main, "5+"); assert.equal(C.displayState("5+").top, "= 5");
  assert.equal(C.displayState("-5").entry, "-5");
});
